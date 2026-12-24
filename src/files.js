"use strict";
const utf = (s) => new TextEncoder().encode(s);
function to64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i += 16384) s += String.fromCharCode(...u8.subarray(i, i + 16384));
  return btoa(s);
}
const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function getKey(password, salt) {
  if (!globalThis.crypto?.subtle) throw Error("Web Crypto ist in diesem Browser nicht verfügbar.");
  const key = await crypto.subtle.importKey("raw", utf(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
// A draft may retain adapted ESCO text in a saved profile or a hidden training field.
function draftPayload(d) {
  const payload = { draft: validateDraft(d), content: documents(d) };
  if (usesEsco(d) || d.trainingSources.length || d.library.some((p) => p.esco.length)) {
    const { publication, version, rights, terms, source, de, en } = esco.meta;
    payload.escoNotice = { publication, version, rights, terms, source, de, en };
  }
  return payload;
}
function draftBytes(payload) {
  const data = utf(JSON.stringify(payload));
  if (data.length > 3000000) throw Error("Entwurf zu groß. Bitte Logo oder Texte verkleinern.");
  return data;
}
async function seal(d, password) {
  if (password.trim().length < 12) throw Error("Mindestens zwölf Zeichen für das Passwort verwenden.");
  const data = draftBytes(draftPayload(d));
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await getKey(password, salt);
  const bytes = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  return JSON.stringify({
    format: "ZGN1",
    salt: to64(salt),
    iv: to64(iv),
    ciphertext: to64(new Uint8Array(bytes)),
  });
}
async function unseal(text, password, allowChanges = () => false) {
  const invalid = "Datei beschädigt oder Passwort falsch.";
  if (text.length > 4500000) throw Error("Entwurfsdatei zu groß.");
  let data;
  try {
    const box = JSON.parse(text),
      iv = from64(box.iv),
      salt = from64(box.salt);
    if (box.format !== "ZGN1" || iv.length !== 12 || salt.length !== 16) throw Error();
    const key = await getKey(password, salt);
    data = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, from64(box.ciphertext));
  } catch {
    throw Error(invalid);
  }
  return restoreDraft(JSON.parse(new TextDecoder().decode(data)), allowChanges);
}
function restoreDraft(box, allowChanges) {
  const result = validateDraft(upgradeLegacy(box.draft));
  if (JSON.stringify(box.content) !== JSON.stringify(documents(result)) && !allowChanges())
    throw Error(
      "Der Wortlaut hat sich gegenüber dem gespeicherten Stand geändert. Bitte mit der ursprünglichen HTML-Version öffnen.",
    );
  return result;
}

// Ein unkomprimiertes ZIP mit UTF-8-Dateinamen für das kleine OOXML-Paket.
function zip(files) {
  const chunks = [],
    central = [];
  let offset = 0,
    size = 0;
  const u16 = (n) => [n & 255, (n >>> 8) & 255];
  const u32 = (n) => [...u16(n), ...u16(n >>> 16)];
  for (const [key, data] of Object.entries(files)) {
    const name = utf(key),
      bytes = typeof data === "string" ? utf(data) : data;
    let crc = -1;
    for (const x of bytes) {
      crc ^= x;
      for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const meta = [
      ...u16(20),
      ...u16(2048),
      ...u16(0),
      ...u16(0),
      ...u16(33),
      ...u32(~crc),
      ...u32(bytes.length),
      ...u32(bytes.length),
      ...u16(name.length),
      ...u16(0),
    ];
    const file = Uint8Array.from([...u32(0x04034b50), ...meta, ...name]);
    const entry = Uint8Array.from([
      ...u32(0x02014b50),
      ...u16(20),
      ...meta,
      ...new Array(10).fill(0),
      ...u32(offset),
      ...name,
    ]);
    chunks.push(file, bytes);
    central.push(entry);
    offset += file.length + bytes.length;
    size += entry.length;
  }
  const end = Uint8Array.from([
    ...u32(0x06054b50),
    ...u32(0),
    ...u16(central.length),
    ...u16(central.length),
    ...u32(size),
    ...u32(offset),
    ...u16(0),
  ]);
  return new Blob([...chunks, ...central, end], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}
const escapeText = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
function word(d, logoSize) {
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const ns = "http://schemas.openxmlformats.org/";
  const w = ns + "wordprocessingml/2006/main",
    r = ns + "officeDocument/2006/relationships";
  const type = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
  const rels = (rows) =>
    xml +
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships">' +
    rows
      .map(
        ([id, kind, target]) =>
          '<Relationship Id="' + id + '" Type="' + r + "/" + kind + '" Target="' + target + '"/>',
      )
      .join("") +
    "</Relationships>";
  const entries = {},
    relsDoc = [["footer", "footer", "footer1.xml"]];
  let extra = "",
    picture = "";
  if (d.logo) {
    const extension = d.logo.startsWith("data:image/jpeg;") ? "jpeg" : "png";
    const path = "media/logo." + extension;
    entries["word/" + path] = from64(d.logo.split(",")[1]);
    relsDoc.push(["logo", "image", path]);
    extra = '<Default Extension="' + extension + '" ContentType="image/' + extension + '"/>';
    const scale = Math.min(1450000 / logoSize.width, 520000 / logoSize.height);
    const dims =
      'cx="' + Math.round(logoSize.width * scale) + '" cy="' + Math.round(logoSize.height * scale) + '"';
    picture =
      '<w:r><w:drawing><wp:inline xmlns:wp="' +
      ns +
      'drawingml/2006/wordprocessingDrawing"><wp:extent ' +
      dims +
      "/>" +
      '<wp:docPr id="ID" name="Logo"/><a:graphic xmlns:a="' +
      ns +
      'drawingml/2006/main"><a:graphicData uri="' +
      ns +
      'drawingml/2006/picture">' +
      '<pic:pic xmlns:pic="' +
      ns +
      'drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="Logo"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="logo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ' +
      dims +
      '/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      "</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>";
  }
  entries["[Content_Types].xml"] =
    xml +
    '<Types xmlns="' +
    ns +
    'package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    extra +
    '<Override PartName="/word/document.xml" ContentType="' +
    type +
    'document.main+xml"/>' +
    '<Override PartName="/word/footer1.xml" ContentType="' +
    type +
    'footer+xml"/></Types>';
  entries["_rels/.rels"] = rels([["doc", "officeDocument", "word/document.xml"]]);
  entries["word/_rels/document.xml.rels"] = rels(relsDoc);
  let lang = "de-DE";
  const para = (text, opts = {}) => {
    const {
      size = 23,
      bold = false,
      before = 0,
      after = 145,
      keep = false,
      breakPage = false,
      head = "",
      bullet = false,
    } = opts;
    const value = escapeText(text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""))
      .split(/\r\n?|\n/)
      .join('</w:t><w:br/><w:t xml:space="preserve">');
    return (
      "<w:p><w:pPr>" +
      (keep ? "<w:keepNext/>" : "") +
      "<w:keepLines/>" +
      (breakPage ? "<w:pageBreakBefore/>" : "") +
      '<w:spacing w:before="' +
      before +
      '" w:after="' +
      after +
      '" w:line="300" w:lineRule="auto"/>' +
      (bullet ? '<w:ind w:left="340" w:hanging="280"/>' : "") +
      "</w:pPr>" +
      head +
      "<w:r><w:rPr>" +
      '<w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/>' +
      (bold ? "<w:b/>" : "") +
      '<w:sz w:val="' +
      size +
      '"/><w:lang w:val="' +
      lang +
      '"/></w:rPr>' +
      '<w:t xml:space="preserve">' +
      value +
      "</w:t></w:r></w:p>"
    );
  };
  entries["word/footer1.xml"] =
    xml + '<w:ftr xmlns:w="' + w + '">' + para(d.footer, { size: 18, after: 0 }) + "</w:ftr>";
  const body = documents(d)
    .map(({ en, blocks }, i) => {
      lang = en ? "en-GB" : "de-DE";
      let out = para((picture ? "   " : "") + d.company, {
        size: 26,
        bold: true,
        after: 320,
        keep: true,
        head: picture.replace('id="ID"', 'id="' + (i + 1) + '"'),
        breakPage: i > 0,
      });
      for (const [n, b] of blocks.entries()) {
        if (b.type === "sign")
          out +=
            para(b.line, { before: 160, after: 650, keep: true }) +
            para([b.name, b.position].filter(Boolean).join("\n"), {
              size: 22,
              keep: blocks[n + 1]?.type === "credit",
            });
        else if (b.type === "title") out += para(b.text, { size: 38, bold: true, after: 290, keep: true });
        else if (b.type === "credit") out += para(b.text, { before: 100, after: 0, size: 16 });
        else if (b.type === "item") out += para("•   " + b.text, { bullet: true, after: 85 });
        else if (b.type === "role") out += para(b.text, { before: 75, bold: true, after: 95, keep: true });
        else out += para(b.text);
      }
      return out;
    })
    .join("");
  entries["word/document.xml"] =
    xml +
    '<w:document xmlns:w="' +
    w +
    '" xmlns:r="' +
    r +
    '"><w:body>' +
    body +
    '<w:sectPr><w:footerReference w:type="default" r:id="footer"/><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1134" w:right="1247" w:bottom="1247" w:left="1247" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
  return zip(entries);
}
