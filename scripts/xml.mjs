// XML escaping and a strict parser.
//
// The sitemap is assembled from strings that contain product names, image
// titles and URLs, so every one of those values has to be escaped before it
// goes into the document. "Escaped correctly" only means something if
// something then parses the result, so this module also contains a small
// parser that rejects exactly what breaks a real consumer - Google Search
// Console among them:
//
//   • a bare "&" in a text node (the "&" in "A4 Wedding & Couple Frame");
//   • an unclosed or mismatched tag;
//   • a raw "<" or ">" inside text;
//   • an entity reference that is not one XML defines.
//
// The parser is deliberately strict rather than lenient: a sitemap that
// parses here will parse in Google's parser.

const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/**
 * Escapes a value for use in XML text or in an attribute value.
 *
 * `&` first, always - escaping the ampersands before anything else is what
 * stops the ampersands this function introduces from being escaped again.
 */
export function escapeXml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Parses an XML document and returns its root element.
 *
 * Throws an Error with the line and column of the first problem it finds.
 */
export function parseXml(xml, { source = 'XML' } = {}) {
  if (typeof xml !== 'string') throw new TypeError(`${source}: expected a string`);

  let pos = 0;
  const fail = (msg, at = pos) => {
    const upto = xml.slice(0, at);
    const line = upto.split('\n').length;
    const column = at - upto.lastIndexOf('\n');
    throw new Error(`${source} is not well-formed: ${msg} (line ${line}, column ${column})`);
  };

  /**
   * Validates and decodes the entity references in one pass.
   *
   * A single pass matters: decoding first and then hunting for a leftover "&"
   * would flag the ampersand that "&amp;" had just become. Here every "&" is
   * either the start of a well-formed reference - which is decoded - or a bare
   * ampersand, which is an error.
   */
  const decodeEntities = (text, at) => {
    let out = '';
    let i = 0;
    while (i < text.length) {
      const amp = text.indexOf('&', i);
      if (amp === -1) { out += text.slice(i); break; }
      out += text.slice(i, amp);
      const match = /^&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/.exec(text.slice(amp));
      if (!match) fail('a bare "&" - it must be written as "&amp;"', at + amp);
      const name = match[1];
      if (name[0] === '#') {
        const code = name[1] === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
        if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) {
          fail(`"&${name};" is not a valid character reference`, at + amp);
        }
        out += String.fromCodePoint(code);
      } else {
        if (!Object.prototype.hasOwnProperty.call(ENTITIES, name)) {
          fail(`"&${name};" is not an XML entity`, at + amp);
        }
        out += ENTITIES[name];
      }
      i = amp + match[0].length;
    }
    return out;
  };

  const root = { name: '#document', attrs: {}, children: [], text: '' };
  const stack = [root];
  const current = () => stack[stack.length - 1];

  while (pos < xml.length) {
    const lt = xml.indexOf('<', pos);

    if (lt === -1) {
      // Text after the last tag.
      if (xml.slice(pos).trim()) fail('text outside the root element');
      break;
    }

    if (lt > pos) {
      const text = xml.slice(pos, lt);
      if (text.includes('>')) fail('a ">" in a text node must be written as "&gt;"');
      current().text += decodeEntities(text, pos);
      pos = lt;
    }

    if (xml.startsWith('<!--', pos)) {
      const end = xml.indexOf('-->', pos + 4);
      if (end === -1) fail('unterminated comment');
      pos = end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', pos)) {
      const end = xml.indexOf(']]>', pos + 9);
      if (end === -1) fail('unterminated CDATA section');
      current().text += xml.slice(pos + 9, end);
      pos = end + 3;
      continue;
    }
    if (xml.startsWith('<?', pos)) {
      const end = xml.indexOf('?>', pos + 2);
      if (end === -1) fail('unterminated processing instruction');
      pos = end + 2;
      continue;
    }
    if (xml.startsWith('<!', pos)) {
      // DOCTYPE and friends - skipped, but they must be terminated.
      const end = xml.indexOf('>', pos);
      if (end === -1) fail('unterminated declaration');
      pos = end + 1;
      continue;
    }

    const isClosing = xml.startsWith('</', pos);
    const tagEnd = xml.indexOf('>', pos);
    if (tagEnd === -1) fail('unterminated tag');
    let tag = xml.slice(pos + (isClosing ? 2 : 1), tagEnd).trim();
    pos = tagEnd + 1;

    if (isClosing) {
      const name = tag.split(/\s/)[0];
      const open = current();
      if (open.name !== name) fail(`</${name}> does not close <${open.name}>`);
      stack.pop();
      if (stack.length === 0 && xml.slice(pos).trim()) fail('content after the root element');
      continue;
    }

    const selfClosing = tag.endsWith('/');
    if (selfClosing) tag = tag.slice(0, -1).trim();

    const nameMatch = /^([^\s/>]+)/.exec(tag);
    if (!nameMatch) fail('a tag with no name');
    const name = nameMatch[1];
    if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(name)) fail(`"${name}" is not a valid element name`);

    const attrs = {};
    const attrText = tag.slice(name.length);
    const attrRe = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let m;
    let consumed = 0;
    while ((m = attrRe.exec(attrText))) {
      consumed = m.index + m[0].length;
      attrs[m[1]] = decodeEntities(m[3] ?? m[4] ?? '', pos);
    }
    if (attrText.slice(consumed).trim()) fail(`malformed attributes on <${name}>`);

    const node = { name, attrs, children: [], text: '' };
    current().children.push(node);
    if (!selfClosing) stack.push(node);
  }

  if (stack.length !== 1) fail(`<${stack[stack.length - 1].name}> is never closed`);
  return root;
}

/** Every element in a parsed document, in document order. */
export function allElements(node, out = []) {
  for (const child of node.children || []) {
    out.push(child);
    allElements(child, out);
  }
  return out;
}

/** The text of every element with the given name. */
export function textOf(node, name) {
  return allElements(node)
    .filter((el) => el.name === name)
    .map((el) => el.text.trim());
}
