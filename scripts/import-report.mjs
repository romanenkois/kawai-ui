// Writes a page about how the library's files import each other: which folder would gain most
// from one barrel (and whether that barrel makes a runtime loop), what the imports were before,
// and every name one file imports with the lines that use it. Only a report: it checks nothing
// and never fails on what it finds. Specs, `lib/testing` and Sass `@use` lines are left out.
//
// `npm run imports` writes `dist/import-report.html` from the working tree. It compares with the
// last commit, or with the one before it when nothing in the library is uncommitted.
// `npm run imports -- --ref <commit or branch>` compares with any other one.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.join(import.meta.dirname, '..');
const SRC = 'projects/kawai-ui/src';
const OUT = path.join(ROOT, 'dist/import-report.html');
const REF = process.argv.includes('--ref')
  ? process.argv[process.argv.indexOf('--ref') + 1]
  : undefined;

const git = (...args) => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8' }).trim();
const dirty = git('status', '--porcelain', '--', 'projects/kawai-ui/src') !== '';
const ref = REF ?? (dirty ? 'HEAD' : 'HEAD~1');
const r = analyze(ref);

const { files, edges, info } = r.now;
const index = new Map(files.map((f, i) => [f, i]));
const syms = [],
  symIndex = new Map();
const imports = files.map(() => []);
for (const e of edges) {
  if (e.re) {
    continue;
  }
  imports[index.get(e.from)].push({
    line: e.line,
    n: e.n,
    spec: e.spec,
    to: e.to ? index.get(e.to) : null,
    type: e.type,
    kw: e.typeSyntax,
    names: e.names.map((name, i) => {
      const s = e.found[i];
      if (!s) {
        return [null, name, e.uses[i]];
      }
      const key = `${s.file}:${name}`;
      if (!symIndex.has(key)) {
        symIndex.set(key, syms.length);
        syms.push([name, s.kind, index.get(s.file), s.line, s.doc]);
      }
      return [symIndex.get(key), name, e.uses[i]];
    }),
  });
}
const sum = (t, loopCount) => {
  const own = t.edges.filter((e) => !e.re && e.to);
  return {
    stmts: own.length,
    deep: own.filter((e) => !e.to.endsWith('/index.ts')).length,
    lines: Object.values(t.info).reduce((s, x) => s + x.importLines, 0),
    loops: loopCount,
  };
};
const data = {
  root: path.join(ROOT, SRC),
  at: dirty
    ? 'the working tree, with uncommitted changes'
    : `commit ${git('rev-parse', '--short', 'HEAD')}`,
  ref: git('log', '-1', '--format=%h (%s)', ref),
  files: files,
  imports: imports,
  syms: syms,
  info: files.map((f) => [info[f].importLines, info[f].total]),
  cands: r.candidates.filter((c) => c.stmts - c.stmtsAfter > 5),
  diff: {
    before: sum(r.before, r.loopsBefore.length),
    now: sum(r.now, r.loopsNow.length),
    files: files
      .filter((f) => r.before.info[f] && r.before.info[f].importLines !== info[f].importLines)
      .map((f) => [f, r.before.info[f].importLines, info[f].importLines]),
  },
};
const html = readFileSync(path.join(import.meta.dirname, 'import-report.html'), 'utf8');
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  html.replace('__DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c')),
);
console.log(`Open file://${OUT}`);

function analyze(ref) {
  const now = readTree(path.join(ROOT, SRC));
  const tmp = mkdtempSync(path.join(tmpdir(), 'kawai-imports-'));
  let before;
  try {
    const tar = execFileSync('git', ['-C', ROOT, 'archive', ref, SRC], { maxBuffer: 1 << 28 });
    execFileSync('tar', ['-x', '-C', tmp], { input: tar });
    before = readTree(path.join(tmp, SRC));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return {
    now: now,
    before: before,
    candidates: candidates(now),
    loopsNow: loops(now.files, now.edges),
    loopsBefore: loops(before.files, before.edges),
  };
}

// Lines an import takes at the repo's 100 columns: one, or one per name plus two.
function linesOf(names, spec, type) {
  const line = `import ${type ? 'type ' : ''}{ ${names.join(', ')} } from '${spec}';`;
  return line.length <= 100 ? 1 : names.length + 2;
}

function readTree(root) {
  const files = readdirSync(root, { recursive: true })
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts') && !f.startsWith('lib/testing'))
    .sort();
  const set = new Set(files),
    edges = [],
    decl = {},
    info = {},
    sources = {};
  for (const f of files) {
    const sf = ts.createSourceFile(
      f,
      readFileSync(path.join(root, f), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    sources[f] = sf;
    decl[f] = {};
    const line = (n) => sf.getLineAndCharacterOfPosition(n).line + 1;
    const add = (name, kind, node) => {
      const doc = ts
        .getJSDocCommentsAndTags(node)
        .filter((d) => ts.isJSDoc(d))
        .map((d) => ts.getTextOfJSDocComment(d.comment) ?? '')
        .join(' ');
      decl[f][name] ??= {
        kind: kind,
        line: line(node.getStart()),
        doc:
          doc
            .replace(/\s+/g, ' ')
            .trim()
            .match(/^.*?[.!?](?=\s|$)/)?.[0] ?? doc.replace(/\s+/g, ' ').trim(),
      };
    };
    let importLines = 0;
    for (const s of sf.statements) {
      if (ts.isInterfaceDeclaration(s)) {
        add(s.name.text, 'interface', s);
      } else if (ts.isTypeAliasDeclaration(s)) {
        add(s.name.text, 'type', s);
      } else if (ts.isClassDeclaration(s) && s.name) {
        add(s.name.text, 'class', s);
      } else if (ts.isFunctionDeclaration(s) && s.name) {
        add(s.name.text, 'function', s);
      } else if (ts.isVariableStatement(s)) {
        s.declarationList.declarations.forEach((d) => add(d.name.getText(), 'const', s));
      }
      if (!(ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) || !s.moduleSpecifier) {
        continue;
      }
      const re = ts.isExportDeclaration(s),
        spec = s.moduleSpecifier.text;
      const els = re ? s.exportClause?.elements : s.importClause?.namedBindings?.elements;
      const names = els ? els.map((e) => (e.propertyName ?? e.name).text) : ['*'];
      const typeSyntax = re ? s.isTypeOnly : !!s.importClause?.isTypeOnly;
      const from = line(s.getStart()),
        n = line(s.end) - from + 1;
      if (!re) {
        importLines += n;
      }
      let to = null;
      if (spec.startsWith('.')) {
        const b = path.posix.normalize(path.posix.join(path.posix.dirname(f), spec));
        to = [b + '.ts', b + '/index.ts'].find((x) => set.has(x));
        if (!to) {
          throw new Error(`${f}: cannot resolve ${spec}`);
        }
      }
      edges.push({
        from: f,
        to: to,
        spec: spec,
        re: re,
        typeSyntax: typeSyntax,
        names: names,
        line: from,
        n: n,
      });
    }
    info[f] = { importLines: importLines, total: line(sf.end) };
  }
  const out = {};
  for (const e of edges) {
    if (e.re && e.to) {
      (out[e.from] ??= []).push(e);
    }
  }
  const find = (f, name, seen = new Set()) => {
    if (seen.has(f)) {
      return null;
    }
    seen.add(f);
    if (decl[f][name]) {
      return { file: f, ...decl[f][name] };
    }
    for (const e of out[f] ?? []) {
      if (e.names[0] === '*' || e.names.includes(name)) {
        const r = find(e.to, name, seen);
        if (r) {
          return r;
        }
      }
    }
    return null;
  };
  for (const e of edges) {
    if (e.re) {
      e.type = e.typeSyntax;
      continue;
    }
    e.found = e.to ? e.names.map((n) => find(e.to, n)) : e.names.map(() => null);
    if (e.to && e.found.some((x) => !x)) {
      throw new Error(`${e.from}: unknown name in ${e.names}`);
    }
    e.type =
      e.typeSyntax || (!!e.to && e.found.every((x) => x.kind === 'type' || x.kind === 'interface'));
    e.uses = usesOf(sources[e.from], e.names);
  }
  return { files: files, edges: edges, info: info };
}

function usesOf(sf, names) {
  const res = Object.fromEntries(names.map((n) => [n, {}]));
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      return;
    }
    if (ts.isIdentifier(node) && Object.hasOwn(res, node.text)) {
      const p = node.parent;
      const isName =
        (ts.isPropertyAccessExpression(p) && p.name === node) ||
        ((ts.isPropertyAssignment(p) ||
          ts.isPropertyDeclaration(p) ||
          ts.isPropertySignature(p) ||
          ts.isMethodDeclaration(p)) &&
          p.name === node);
      if (!isName) {
        let how = 'read';
        if (
          ts.isTypeReferenceNode(p) ||
          ts.isExpressionWithTypeArguments(p) ||
          ts.isTypeQueryNode(p) ||
          ts.isQualifiedName(p)
        ) {
          how = ts.isExpressionWithTypeArguments(p) ? 'extends' : 'type';
        } else if (ts.isCallExpression(p) && p.expression === node) {
          how = ts.isDecorator(p.parent) ? 'decorator' : 'called';
        } else if (ts.isPropertyAccessExpression(p) && ts.isCallExpression(p.parent)) {
          how = 'called';
        } else if (ts.isCallExpression(p) && p.expression.getText() === 'inject') {
          how = 'injected';
        } else if (ts.isNewExpression(p)) {
          how = 'created';
        } else if (ts.isCallExpression(p)) {
          how = 'passed';
        } else if (
          ts.isArrayLiteralExpression(p) &&
          ts.isPropertyAssignment(p.parent) &&
          ['imports', 'hostDirectives', 'providers'].includes(p.parent.name.getText())
        ) {
          how = p.parent.name.getText() === 'imports' ? 'in the template' : p.parent.name.getText();
        }
        (res[node.text][how] ??= []).push(
          sf.getLineAndCharacterOfPosition(node.getStart()).line + 1,
        );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return names.map((n) => res[n]);
}

// Runtime loops between files, each as its members.
function loops(files, edges) {
  const adj = new Map(files.map((f) => [f, []]));
  for (const e of edges) {
    if (e.to && !e.type) {
      if (!adj.has(e.from)) {
        adj.set(e.from, []);
      }
      if (!adj.has(e.to)) {
        adj.set(e.to, []);
      }
      adj.get(e.from).push(e.to);
    }
  }
  let i = 0;
  const ix = new Map(),
    lo = new Map(),
    on = new Set(),
    st = [],
    out = [];
  const v = (n) => {
    ix.set(n, i);
    lo.set(n, i++);
    st.push(n);
    on.add(n);
    for (const m of adj.get(n)) {
      if (!ix.has(m)) {
        v(m);
        lo.set(n, Math.min(lo.get(n), lo.get(m)));
      } else if (on.has(m)) {
        lo.set(n, Math.min(lo.get(n), ix.get(m)));
      }
    }
    if (lo.get(n) === ix.get(n)) {
      const c = [];
      let m;
      do {
        m = st.pop();
        on.delete(m);
        c.push(m);
      } while (m !== n);
      if (c.length > 1) {
        out.push(c);
      }
    }
  };
  [...adj.keys()].forEach((n) => ix.has(n) || v(n));
  return out;
}

// What one barrel over `dir` would do: every import into it from outside goes to <dir>/index.ts.
function simulate(tree, dir, skip = []) {
  const inside = (f) => f.startsWith(dir + '/') && !skip.some((s) => f.startsWith(s + '/'));
  const index = `${dir}/index.ts`;
  const into = tree.edges.filter(
    (e) =>
      e.to &&
      !e.re &&
      inside(e.to) &&
      !inside(e.from) &&
      !skip.some((s) => e.from.startsWith(s + '/')),
  );
  // skipped folders sit inside `dir`: they keep importing files directly
  const byFile = {};
  for (const e of into) {
    (byFile[e.from] ??= []).push(e);
  }
  let stmts = 0,
    lines = 0,
    stmtsAfter = 0,
    linesAfter = 0;
  for (const [f, es] of Object.entries(byFile)) {
    let spec = path.posix.relative(path.posix.dirname(f), dir);
    if (!spec.startsWith('.')) {
      spec = './' + spec;
    }
    for (const t of [false, true]) {
      const g = es.filter((e) => e.typeSyntax === t);
      if (!g.length) {
        continue;
      }
      stmts += g.length;
      lines += g.reduce((s, e) => s + e.n, 0);
      stmtsAfter++;
      linesAfter += linesOf([...new Set(g.flatMap((e) => e.names))], spec, t);
    }
  }
  const real = (e) => (e.found?.length ? [...new Set(e.found.map((x) => x.file))] : [e.to]);
  const needed = new Set(into.flatMap(real));
  const moved = new Set(into);
  const edges = tree.edges
    .filter((e) => e.to && !moved.has(e))
    .concat(
      into.map((e) => ({ from: e.from, to: index, type: e.type })),
      [...needed].map((to) => ({ from: index, to: to, type: false })),
    );
  const bad = loops(tree.files, edges).filter((c) => c.includes(index));
  let path_ = null;
  if (bad.length) {
    path_ = shortest(index, edges, new Set(bad[0]));
  }
  // Runtime imports from inside back into components or directives: one import the other way closes a loop.
  const reach = tree.edges
    .filter(
      (e) =>
        e.to &&
        !e.re &&
        !e.type &&
        inside(e.from) &&
        !e.to.startsWith(dir + '/') &&
        /^lib\/ui\/(components|directives)\//.test(e.to) &&
        e.from !== e.to,
    )
    .map((e) => ({ from: e.from, to: e.to, line: e.line }));
  return {
    dir: dir,
    exists: tree.files.includes(index),
    reach: reach,
    skip: skip,
    stmts: stmts,
    stmtsAfter: stmtsAfter,
    lines: lines,
    linesAfter: linesAfter,
    files: Object.keys(byFile).length,
    targets: new Set(into.map((e) => e.to)).size,
    internal: needed.size,
    loop: path_,
  };
}
function shortest(start, edges, within) {
  const prev = new Map(),
    q = [start];
  while (q.length) {
    const n = q.shift();
    for (const e of edges) {
      if (e.from === n && !e.type && within.has(e.to)) {
        if (e.to === start) {
          const p = [start];
          let m = n;
          while (m !== start) {
            p.unshift(m);
            m = prev.get(m);
          }
          p.unshift(start);
          return p;
        }
        if (!prev.has(e.to)) {
          prev.set(e.to, n);
          q.push(e.to);
        }
      }
    }
  }
  return null;
}
function candidates(tree) {
  const dirs = new Set();
  for (const f of tree.files) {
    const d = path.posix.dirname(f);
    if (
      /^lib\/(defaults|theme|utils)$/.test(d) ||
      /^lib\/ui\/(shared|directives|components)\/[^/]+$/.test(d)
    ) {
      dirs.add(d);
    }
  }
  ['lib/ui/shared', 'lib/ui/directives', 'lib/ui/components'].forEach((d) => dirs.add(d));
  const res = [];
  for (const d of dirs) {
    const s = simulate(tree, d);
    if (!s.stmts) {
      continue;
    }
    res.push(s);
    if (d === 'lib/ui/shared' && s.reach.length) {
      const skip = [...new Set(s.reach.map((e) => e.from.split('/').slice(0, 4).join('/')))];
      const t = simulate(tree, d, skip);
      if (t.stmts) {
        res.push(t);
      }
    }
  }
  return res.sort((a, b) => b.stmts - b.stmtsAfter - (a.stmts - a.stmtsAfter));
}
