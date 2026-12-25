/**
 * The dashboard's texts and their translations (src/i18n/dictionaries).
 *
 *   node scripts/dashboard-texts.mjs                    how many texts each language has, and the ones it lacks
 *   node scripts/dashboard-texts.mjs --missing out.json the lacking ones as [{ en, ar, files, count? }], to translate
 *   node scripts/dashboard-texts.mjs --add fr in.json   puts { "English text": "traduction" } in a dictionary
 *
 * It reads the source, so a text is found wherever it is written: beside its
 * Arabic ({ en, ar }, label/labelAr, labelEn/label, "English", "عربي"), in a
 * table named *_EN, or handed to inLanguage(). A text written as a function is
 * listed as it is looked up, its values as {0}, {1} (languages.ts).
 *
 * What a shopper reads (starter pages, policies, the store's own words) is not
 * the dashboard's and is left out: SHOPPER_FILES.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FRONTEND = path.resolve(APP, "../..");
const DICTIONARIES = path.join(APP, "src/i18n/dictionaries");
/** Texts the server sends in both languages. Read only where the API's repository stands around this one. */
const SERVER = path.resolve(FRONTEND, "../src/modules");
const SERVER_FILES = ["payments/gateways", "billing/featureCatalog.js", "automations/automationTemplates.js", "orders/orderExportService.js"];
const SHOPPER_FILES = /i18n\/(languages|dictionaries)|presetCopy|policyTemplates|templates\/singleProduct|funnels\/funnelPages|cart-rewards/;
/** Files of the page builder: the labels of its blocks are the dashboard's, what the blocks put on a page is not. */
const BLOCK_FILES = /website\/editor\/(blocks|xsBlocks|showcaseBlocks|builderExtraBlocks)\.ts$/;
const BLOCK_CONTENT = /^(defaultProps|defaults|content|props|section|elements|build|create|children|items)$/;
const BLOCK_LABELS = /^(label|hint|description|itemLabel|placeholder|title|unset)$/;
const LABEL_HELPERS = /^(sectionSettingLabel|sectionSettingOption|optionLabel|fieldLabel|fieldHint|elementLabel|inLanguage)$/;

const ARABIC = /[\u0600-\u06ff]/;
/** An address, a colour, a class name or a code: nothing to translate. Neither is a text its Arabic leaves as it is (SKU, {n} / {max}). */
const CODE = /^(https?:|\/[a-z]|#[0-9a-f]{3,8}$|[a-z]+(-[a-z0-9]+)+$|[a-z]+[A-Z]\w+$|[A-Z_]+_[A-Z_]+$)/;

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory()) return /node_modules|dist|__|dictionaries/.test(entry.name) ? [] : sourceFiles(at);
    return /\.(tsx?|js)$/.test(entry.name) && !/\.(test|stories|d)\./.test(entry.name) ? [at] : [];
  });
}

const bare = (node) => {
  while (node && (ts.isAsExpression(node) || ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node))) node = node.expression;
  return node;
};
const nameOf = (property) => property.name?.getText().replace(/['"]/g, "");

/** Every text of the dashboard: English -> { ar, files, count }. */
export function dashboardTexts() {
  const texts = new Map();
  const files = [path.join(APP, "src"), path.join(FRONTEND, "packages/ui/src"), path.join(FRONTEND, "packages/api-client/src")].flatMap(sourceFiles);
  for (const file of SERVER_FILES.map((name) => path.join(SERVER, name))) {
    if (fs.existsSync(file)) files.push(...(fs.statSync(file).isDirectory() ? sourceFiles(file) : [file]));
  }
  for (const file of files) {
    const shown = path.relative(FRONTEND, file).replaceAll("\\", "/");
    if (!SHOPPER_FILES.test(shown)) readFile(file, shown, texts);
  }
  return texts;
}

function readFile(file, shown, texts) {
  const kind = file.endsWith("x") ? ts.ScriptKind.TSX : file.endsWith(".js") ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, kind);
  const consts = new Map();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList.declarations) if (initializer && ts.isIdentifier(name)) consts.set(name.text, bare(initializer));
  }

  const add = (english, arabic, count = false) => {
    if (!/[A-Za-z]/.test(english) || CODE.test(english) || ARABIC.test(english[0]) || arabic === english || english.includes("{{")) return;
    const text = texts.get(english) ?? { ar: null, files: new Set(), count: false };
    text.ar ??= arabic ?? null;
    text.files.add(shown);
    text.count ||= count;
    texts.set(english, text);
  };

  /** A text known without running anything, or null. */
  const literal = (node) => {
    node = bare(node);
    if (!node) return null;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isIdentifier(node)) {
      const value = consts.get(node.text);
      if (value && (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value) || ts.isNumericLiteral(value))) return value.text;
      return null;
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const [left, right] = [literal(node.left), literal(node.right)];
      return left === null || right === null ? null : left + right;
    }
    if (!ts.isTemplateExpression(node)) return null;
    let text = node.head.text;
    for (const span of node.templateSpans) {
      const value = literal(span.expression);
      if (value === null) return null;
      text += value + span.literal.text;
    }
    return text;
  };

  /** What a text written as a function says, for the values that change its words: a count of one, or a code it has names for. */
  const sentences = (node, arabic) => {
    const run = (fn) => {
      const js = (code) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText;
      const around = [...consts].filter(([, value]) => ts.isStringLiteral(value) || ts.isObjectLiteralExpression(value)).map(([name, value]) => `const ${name} = ${value.getText()};`);
      for (const lead of ["", around.join("\n")]) {
        try {
          return new Function(`${js(`${lead}\nconst said = ${fn.getText()};`)}\nreturn said;`)();
        } catch {
          // It leans on a constant of its file: tried again with them, then given up on.
        }
      }
      return null;
    };
    const said = run(node);
    if (!said) return;
    const saidArabic = arabic && (ts.isArrowFunction(arabic) || ts.isFunctionExpression(arabic)) ? run(arabic) : null;
    const call = (fn, values) => {
      try {
        const text = fn?.(...values);
        return typeof text === "string" && !/undefined|NaN|\[object/.test(text) ? text : null;
      } catch {
        return null;
      }
    };
    const blanks = node.parameters.map((_, i) => `{${i}}`);
    const plain = call(said, blanks);
    if (plain !== null) add(plain, call(saidArabic, blanks));
    const codes = new Set();
    const collect = (child) => {
      if (ts.isStringLiteral(child)) codes.add(child.text);
      if (ts.isPropertyAssignment(child)) codes.add(nameOf(child));
      ts.forEachChild(child, collect);
    };
    collect(node.body);
    const tried = [...[...codes].filter((code) => code.length < 24), 0, 1, 2, 3, "", true, false];
    blanks.forEach((_, at) => {
      for (const value of tried) {
        const values = blanks.with(at, value);
        const text = call(said, values);
        if (text === null || text === value || (typeof value === "boolean" && /true|false/.test(text))) continue;
        if (plain?.replaceAll(blanks[at], String(value)).toLowerCase() === text.toLowerCase()) continue;
        const back = (words) => (typeof value === "number" && words ? words.replaceAll(String(value), blanks[at]) : words);
        add(back(text), back(call(saidArabic, values)));
      }
    });
  };

  const pair = (english, arabic, key = "") => {
    english = bare(english);
    arabic = bare(arabic);
    const text = literal(english);
    if (text !== null) return add(text, literal(arabic), /(_other|^other)$/.test(key));
    if (ts.isObjectLiteralExpression(english)) {
      for (const property of english.properties) {
        if (!ts.isPropertyAssignment(property)) continue;
        const same = arabic && ts.isObjectLiteralExpression(arabic) ? arabic.properties.find((other) => nameOf(other) === nameOf(property)) : null;
        pair(property.initializer, same?.initializer, nameOf(property));
      }
      return;
    }
    if (ts.isArrayLiteralExpression(english)) {
      english.elements.forEach((element, i) => pair(element, arabic && ts.isArrayLiteralExpression(arabic) ? arabic.elements[i] : null));
      return;
    }
    if (ts.isConditionalExpression(english)) {
      const both = arabic && ts.isConditionalExpression(arabic) ? [arabic.whenTrue, arabic.whenFalse] : [arabic, arabic];
      pair(english.whenTrue, both[0], key);
      pair(english.whenFalse, both[1], key);
      return;
    }
    if (ts.isArrowFunction(english) || ts.isFunctionExpression(english)) sentences(english, arabic);
  };

  /** "English", "عربي" side by side: a call's arguments, or a pair in a table. */
  const neighbours = (nodes) => {
    nodes.forEach((node, i) => {
      const [english, arabic] = [literal(node), nodes[i + 1] ? literal(nodes[i + 1]) : null];
      if (english && arabic && /^[A-Z]|\s/.test(english) && !ARABIC.test(english) && ARABIC.test(arabic)) add(english, arabic);
    });
  };

  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const of = (key) => node.properties.find((property) => ts.isPropertyAssignment(property) && nameOf(property) === key)?.initializer;
      if (of("en") && of("ar")) pair(of("en"), of("ar"));
      for (const property of node.properties) {
        const key = ts.isPropertyAssignment(property) ? nameOf(property) : "";
        const base = key.slice(0, -2);
        if (key.endsWith("Ar") && of(base)) pair(of(base), property.initializer);
        const arabic = key.endsWith("En") ? (of(base) ?? of(`${base}Ar`)) : null;
        if (arabic && ARABIC.test(arabic.getText())) pair(property.initializer, arabic);
      }
    }
    // The storefront's own words, kept for the box that changes them.
    if (ts.isVariableDeclaration(node) && node.name.getText() === "STORE_WORD_DEFAULTS") return;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && /(^|_)EN$/.test(node.name.text) && node.initializer) {
      pair(node.initializer, consts.get(node.name.text.replace(/EN$/, "AR")));
    }
    if (ts.isArrayLiteralExpression(node) && node.elements.length === 2 && !/search\/|\/help\//.test(shown)) neighbours([...node.elements]);
    if (ts.isCallExpression(node)) {
      neighbours([...node.arguments]);
      if (LABEL_HELPERS.test(node.expression.getText())) {
        for (const argument of node.arguments) if (/[A-Z ]/.test(literal(argument) ?? "")) add(literal(argument), null);
      }
    }
    if (BLOCK_FILES.test(shown) && ts.isPropertyAssignment(node)) {
      if (BLOCK_CONTENT.test(nameOf(node)) && ts.isObjectLiteralExpression(bare(node.initializer))) return;
      if (BLOCK_LABELS.test(nameOf(node)) && literal(node.initializer) !== null) add(literal(node.initializer), null);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

const dictionaryFile = (code) => path.join(DICTIONARIES, `${code}.json`);
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const blanksOf = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join();

function addTranslations(code, file) {
  const dictionary = readJson(dictionaryFile(code));
  const refused = [];
  for (const [english, text] of Object.entries(readJson(file))) {
    // The few-form of a count is kept under its general form, in the language itself.
    if (!String(text).trim() || blanksOf(english) !== blanksOf(text)) refused.push(english);
    else dictionary[english] = text;
  }
  fs.writeFileSync(dictionaryFile(code), `${JSON.stringify(dictionary, null, 2)}\n`);
  console.log(`${code}: ${Object.keys(dictionary).length} texts${refused.length ? `; left out, empty or with other blanks than the English:\n${refused.join("\n")}` : ""}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, first, second] = process.argv.slice(2);
  if (mode === "--add") {
    addTranslations(first, second);
  } else {
    const texts = dashboardTexts();
    const lacking = new Map();
    for (const code of fs.readdirSync(DICTIONARIES).map((name) => name.replace(".json", "")).sort()) {
      const dictionary = readJson(dictionaryFile(code));
      const missing = [...texts.keys()].filter((english) => !Object.hasOwn(dictionary, english));
      for (const english of missing) lacking.set(english, [...(lacking.get(english) ?? []), code]);
      console.log(`${code}: ${texts.size - missing.length} of ${texts.size}`);
    }
    if (mode === "--missing") {
      const list = [...lacking.keys()].map((en) => ({ en, ar: texts.get(en).ar, files: [...texts.get(en).files], ...(texts.get(en).count ? { count: true } : {}) }));
      fs.writeFileSync(first, `${JSON.stringify(list, null, 2)}\n`);
    } else {
      for (const [english, codes] of lacking) console.log(`${JSON.stringify(english)}  ${[...texts.get(english).files][0]}  (${codes.length} languages)`);
    }
  }
}
