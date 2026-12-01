/* Madar design-source runtime (local).
   Renders the .dc.html design files in a plain browser so they can be opened,
   clicked through and screenshotted outside the design canvas.
   Format: <x-dc> markup with {{dotted.holes}}, <sc-for list as>, <sc-if value>,
   <dc-import name ...props>, and a <script type="text/x-dc"> class Component extends DCLogic. */
(function () {
  const css = document.createElement('style');
  css.textContent = 'x-dc{display:none}';
  document.head.appendChild(css);

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
      this.state = Object.assign({}, this.state, p);
      if (this.__rerender) this.__rerender();
    }
  }
  window.DCLogic = DCLogic;

  const cache = {};
  async function load(name) {
    if (cache[name]) return cache[name];
    const url = name.endsWith('.html') ? name : name + '.dc.html';
    const src = await (await fetch(url)).text();
    cache[name] = parse(src);
    return cache[name];
  }
  function parse(src) {
    const helmet = (src.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
    let body = (src.match(/<x-dc>([\s\S]*?)<\/x-dc>/) || [, ''])[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '');
    const sm = src.match(/<script type="text\/x-dc"[^>]*data-props='([^']*)'[^>]*>([\s\S]*?)<\/script>/);
    const meta = sm ? JSON.parse(sm[1] || '{}') : {};
    const code = sm ? sm[2] : 'class Component extends DCLogic { renderVals(){ return {}; } }';
    body = body
      .replace(/<sc-for\b/g, '<template data-k="for"').replace(/<\/sc-for>/g, '</template>')
      .replace(/<sc-if\b/g, '<template data-k="if"').replace(/<\/sc-if>/g, '</template>')
      .replace(/<dc-import\b/g, '<template data-k="import"').replace(/<\/dc-import>/g, '</template>');
    const doc = new DOMParser().parseFromString('<!doctype html><html><body>' + body + '</body></html>', 'text/html');
    const Component = new Function('DCLogic', code + '\n;return Component;')(DCLogic);
    return { helmet, nodes: Array.from(doc.body.childNodes), meta, Component };
  }
  const injected = new Set();
  function injectHelmet(h) {
    if (!h || injected.has(h)) return; injected.add(h);
    const d = new DOMParser().parseFromString('<!doctype html><html><head>' + h + '</head></html>', 'text/html');
    d.head.childNodes.forEach(n => { if (n.nodeType === 1) document.head.appendChild(document.importNode(n, true)); });
  }
  function lookup(scopes, path) {
    const parts = path.split('.');
    for (const s of scopes) {
      if (s && Object.prototype.hasOwnProperty.call(s, parts[0])) {
        let v = s[parts[0]];
        for (let i = 1; i < parts.length; i++) v = v == null ? undefined : v[parts[i]];
        return v;
      }
    }
    return undefined;
  }
  const HOLE = /\{\{\s*([\w$.]+)\s*\}\}/g;
  const WHOLE = /^\s*\{\{\s*([\w$.]+)\s*\}\}\s*$/;
  const str = v => v == null || v === false ? (v === false ? 'false' : '') : String(v);
  function fill(text, scopes) { return text.replace(HOLE, (m, p) => str(lookup(scopes, p))); }
  function raw(text, scopes) { const m = text && text.match(WHOLE); return m ? lookup(scopes, m[1]) : fill(text || '', scopes); }
  const camel = s => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());

  async function instance(name, props) {
    const def = await load(name);
    injectHelmet(def.helmet);
    const p = {};
    Object.entries(def.meta).forEach(([k, v]) => { if (k[0] !== '$' && v && 'default' in v) p[k] = v.default; });
    Object.entries(props || {}).forEach(([k, v]) => {
      const m = def.meta[k];
      p[k] = m && (m.editor === 'number' || typeof m.default === 'number') && v !== '' && !isNaN(v) ? Number(v) : v;
    });
    const inst = new def.Component(p);
    return { def, inst };
  }
  async function renderInstance(def, inst) {
    const vals = inst.renderVals ? inst.renderVals() : {};
    const frag = document.createDocumentFragment();
    for (const n of def.nodes) await renderNode(n, [vals], frag, inst);
    return frag;
  }
  async function renderNode(node, scopes, parent, inst) {
    if (node.nodeType === 3) { parent.appendChild(document.createTextNode(fill(node.nodeValue, scopes))); return; }
    if (node.nodeType !== 1) return;
    if (node.localName === 'template' && node.dataset.k) {
      const k = node.dataset.k, kids = Array.from((node.content || node).childNodes);
      if (k === 'if') { if (raw(node.getAttribute('value'), scopes)) for (const c of kids) await renderNode(c, scopes, parent, inst); return; }
      if (k === 'for') {
        const list = raw(node.getAttribute('list'), scopes) || [], as = node.getAttribute('as') || 'item';
        for (let i = 0; i < list.length; i++) { const sc = [{ [as]: list[i], index: i }].concat(scopes); for (const c of kids) await renderNode(c, sc, parent, inst); }
        return;
      }
      if (k === 'import') {
        const props = {};
        Array.from(node.attributes).forEach(a => { if (a.name !== 'name' && a.name !== 'data-k' && !a.name.startsWith('hint-')) props[camel(a.name)] = raw(a.value, scopes); });
        const { def, inst: child } = await instance(node.getAttribute('name'), props);
        parent.appendChild(await renderInstance(def, child));
        return;
      }
    }
    const el = document.createElementNS(node.namespaceURI, node.localName);
    for (const a of Array.from(node.attributes)) {
      if (/^on[a-z]+$/i.test(a.name)) {
        const fn = raw(a.value, scopes);
        if (typeof fn === 'function') el.addEventListener(a.name.slice(2).toLowerCase(), e => { fn(e); });
        continue;
      }
      el.setAttribute(a.name, a.name === 'style' ? fill(a.value, scopes) : str(raw(a.value, scopes)));
    }
    if (node.localName === 'input' && node.hasAttribute('value')) el.value = el.getAttribute('value');
    for (const c of Array.from(node.childNodes)) await renderNode(c, scopes, el, inst);
    parent.appendChild(el);
  }

  async function boot() {
    const file = decodeURIComponent(location.pathname.split('/').pop() || 'Main.dc.html');
    cache[file] = parse(await (await fetch(location.pathname)).text());
    const { def, inst } = await instance(file, {});
    const q = new URLSearchParams(location.search).get('state');
    if (q) { try { inst.state = Object.assign({}, inst.state, JSON.parse(q)); } catch (e) { console.error('bad state', e); } }
    const mount = document.createElement('div');
    mount.id = 'dc-root';
    let busy = false;
    const draw = async () => {
      if (busy) return; busy = true;
      const frag = await renderInstance(def, inst);
      mount.replaceChildren(frag); busy = false;
    };
    inst.__rerender = draw;
    await draw();
    document.querySelectorAll('x-dc').forEach(n => n.remove());
    document.body.appendChild(mount);
    await document.fonts.ready;
    document.documentElement.dataset.dcReady = '1';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
