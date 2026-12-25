#!/usr/bin/env node
import { createRequire as __orbitRequire } from 'node:module'; const require = __orbitRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from2, except, desc) => {
  if (from2 && typeof from2 === "object" || typeof from2 === "function") {
    for (let key2 of __getOwnPropNames(from2))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from2[key2], enumerable: !(desc = __getOwnPropDesc(from2, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP2 = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap5 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP2;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar3 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq4 = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP2:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP2:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar3(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP2;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap5;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar3;
    exports.isSeq = isSeq4;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key2, node, visitor, path) {
      const ctrl = callVisitor(key2, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key2, path, ctrl);
        return visit_(key2, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key2, node, visitor, path) {
      const ctrl = await callVisitor(key2, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key2, path, ctrl);
        return visitAsync_(key2, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key2, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key2, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key2, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key2, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key2, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key2, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key2, node, path);
      return void 0;
    }
    function replaceNode(key2, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key2] = node;
      } else if (identity.isPair(parent)) {
        if (key2 === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line2, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line2.trim().split(/[ \t]+/);
        const name2 = parts.shift();
        switch (name2) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version2] = parts;
            if (version2 === "1.1" || version2 === "1.2") {
              this.yaml.version = version2;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version2);
              onError(6, `Unsupported YAML version ${version2}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name2}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name2 = `${prefix}${i}`;
        if (!exclude.has(name2))
          return name2;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key2, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key2, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found2 = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found2 = node;
        }
        if (found2 && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found2);
          if (!data) {
            toJS.toJS(found2, null, ctx);
            data = anchors2.get(found2);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found2, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found2;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key2, ...rest] = path;
          const node = this.get(key2, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key2, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key2, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key2);
        const node = this.get(key2, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key2, ...rest] = path;
        const node = this.get(key2, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key2, ...rest] = path;
        if (rest.length === 0)
          return this.has(key2);
        const node = this.get(key2, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key2, ...rest] = path;
        if (rest.length === 0) {
          this.set(key2, value);
        } else {
          const node = this.get(key2, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key2, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str4) => str4.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str4, indent, comment) => str4.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str4.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text5, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text5;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text5.length <= endStep)
        return text5;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text5, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text5[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text5[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text5, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text5[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text5[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text5;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text5;
      if (onFold)
        onFold();
      let res = text5.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text5.length;
        if (fold === 0)
          res = `
${indent}${text5.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text5[fold]}\\`;
          res += `
${indent}${text5.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text5, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text5[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text5[++i];
        } else {
          do {
            ch = text5[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text5[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str4) => /^(%|---|\.\.\.)/m.test(str4);
    function lineLengthOverLimit(str4, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str4.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str4[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str4 = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str4 += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str4 += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str4 += "\\0";
                    break;
                  case "0007":
                    str4 += "\\a";
                    break;
                  case "000b":
                    str4 += "\\v";
                    break;
                  case "001b":
                    str4 += "\\e";
                    break;
                  case "0085":
                    str4 += "\\N";
                    break;
                  case "00a0":
                    str4 += "\\_";
                    break;
                  case "2028":
                    str4 += "\\L";
                    break;
                  case "2029":
                    str4 += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str4 += "\\x" + code.substr(2);
                    else
                      str4 += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str4 += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str4 += "\n";
                  i += 2;
                }
                str4 += indent;
                if (json[i + 2] === " ")
                  str4 += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str4 = start ? str4 + json.slice(start) : json;
      return implicitKey ? str4 : foldFlowLines.foldFlowLines(str4, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str4 = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str4);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str4 : foldFlowLines.foldFlowLines(str4, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name2 = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name2} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify3(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str4 = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str4;
      return identity.isScalar(node) || str4[0] === "{" || str4[0] === "[" ? `${props} ${str4}` : `${props}
${ctx.indent}${str4}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify3;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify3 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key: key2, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key2) && key2.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key2) || !identity.isNode(key2) && typeof key2 === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key2 || keyComment && value == null && !ctx.inFlow || identity.isCollection(key2) || (identity.isScalar(key2) ? key2.type === Scalar.Scalar.BLOCK_FOLDED || key2.type === Scalar.Scalar.BLOCK_LITERAL : typeof key2 === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str4 = stringify3.stringify(key2, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str4.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str4 === "" ? "?" : explicitKey ? `? ${str4}` : str4;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str4 = `? ${str4}`;
        if (keyComment && !keyCommentDone) {
          str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str4;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(keyComment));
        str4 = `? ${str4}
${indent}:`;
      } else {
        str4 = `${str4}:`;
        if (keyComment)
          str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str4.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify3.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str4 += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str4;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge2 = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key2) => (merge2.identify(key2) || identity.isScalar(key2) && (!key2.type || key2.type === Scalar.Scalar.PLAIN) && merge2.identify(key2.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge2.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key2, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key2))
            map.set(key2, value2);
        } else if (map instanceof Set) {
          map.add(key2);
        } else if (!Object.prototype.hasOwnProperty.call(map, key2)) {
          Object.defineProperty(map, key2, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge2;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log2 = require_log();
    var merge2 = require_merge();
    var stringify3 = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key: key2, value }) {
      if (identity.isNode(key2) && key2.addToJSMap)
        key2.addToJSMap(ctx, map, value);
      else if (merge2.isMergeKey(ctx, key2))
        merge2.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key2, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key2, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key2, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key2) && ctx?.doc) {
        const strCtx = stringify3.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key2.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log2.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key2, value, ctx) {
      const k = createNode.createNode(key2, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key2, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key2;
        this.value = value;
      }
      clone(schema) {
        let { key: key2, value } = this;
        if (identity.isNode(key2))
          key2 = key2.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key2, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify3 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify4 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify4(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str5 = stringify3.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str5 += stringifyComment.lineComment(str5, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str5);
      }
      let str4;
      if (lines.length === 0) {
        str4 = flowChars.start + flowChars.end;
      } else {
        str4 = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line2 = lines[i];
          str4 += line2 ? `
${indent}${line2}` : "\n";
        }
      }
      if (comment) {
        str4 += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str4;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str4 = stringify3.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str4.includes("\n"));
        if (i < items.length - 1) {
          str4 += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line2) => sum + line2.length + 2, 2) + (str4.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str4 += ",";
          }
        }
        if (comment)
          str4 += stringifyComment.lineComment(str4, itemIndent, commentString(comment));
        lines.push(str4);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line2) => sum + line2.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str4 = start;
          for (const line2 of lines)
            str4 += line2 ? `
${indentStep}${indent}${line2}` : "\n";
          return `${str4}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key2) {
      const k = identity.isScalar(key2) ? key2.value : key2;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key2 || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key2, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key2, value);
          else if (Array.isArray(replacer) && !replacer.includes(key2))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key2, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key2, value] of obj)
            add(key2, value);
        } else if (obj && typeof obj === "object") {
          for (const key2 of Object.keys(obj))
            add(key2, obj[key2]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key2) {
        const it = findPair(this.items, key2);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key2, keepScalar) {
        const it = findPair(this.items, key2);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key2) {
        return !!findPair(this.items, key2);
      }
      set(key2, value) {
        this.add(new Pair.Pair(key2, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key2) {
        const idx = asItemIndex(key2);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key2, keepScalar) {
        const idx = asItemIndex(key2);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key2) {
        const idx = asItemIndex(key2);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key2, value) {
        const idx = asItemIndex(key2);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key2}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key2 = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key2, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key2) {
      let idx = identity.isScalar(key2) ? key2.value : key2;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str4) => str4,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str4) => new Scalar.Scalar(str4[0] === "t" || str4[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str4) => str4.slice(-3).toLowerCase() === "nan" ? NaN : str4[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str4) => parseFloat(str4),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str4) {
        const node = new Scalar.Scalar(parseFloat(str4));
        const dot = str4.indexOf(".");
        if (dot !== -1 && str4[str4.length - 1] === "0")
          node.minFractionDigits = str4.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str4, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str4) : parseInt(str4.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str4) => str4,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str4) => str4 === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str4, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str4) : parseInt(str4, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str4) => parseFloat(str4),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str4, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str4)}`);
        return str4;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str4 = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str4.length);
          for (let i = 0; i < str4.length; ++i)
            buffer[i] = str4.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str4;
        if (typeof node_buffer.Buffer === "function") {
          str4 = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str4 = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str4.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str4.substr(o, lineWidth);
          }
          str4 = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str4 }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key2, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key2 = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key2 = keys[0];
              value = it[key2];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key2 = it;
          }
          pairs2.items.push(Pair.createPair(key2, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key2, value;
          if (identity.isPair(pair)) {
            key2 = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key2, ctx);
          } else {
            key2 = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key2))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key2, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key: key2 } of pairs$1.items) {
          if (identity.isScalar(key2)) {
            if (seenKeys.includes(key2.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key2.value}`);
            } else {
              seenKeys.push(key2.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str4) => str4.slice(-3).toLowerCase() === "nan" ? NaN : str4[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str4) => parseFloat(str4.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str4) {
        const node = new Scalar.Scalar(parseFloat(str4.replace(/_/g, "")));
        const dot = str4.indexOf(".");
        if (dot !== -1) {
          const f = str4.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str4, offset, radix, { intAsBigInt }) {
      const sign = str4[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str4 = str4.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str4 = `0b${str4}`;
            break;
          case 8:
            str4 = `0o${str4}`;
            break;
          case 16:
            str4 = `0x${str4}`;
            break;
        }
        const n2 = BigInt(str4);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str4, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str4 = value.toString(radix);
        return value < 0 ? "-" + prefix + str4.substr(1) : prefix + str4;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key2) {
        let pair;
        if (identity.isPair(key2))
          pair = key2;
        else if (key2 && typeof key2 === "object" && "key" in key2 && "value" in key2 && key2.value === null)
          pair = new Pair.Pair(key2.key, null);
        else
          pair = new Pair.Pair(key2, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key2, keepPair) {
        const pair = YAMLMap.findPair(this.items, key2);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key2, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key2);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key2));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str4, asBigInt) {
      const sign = str4[0];
      const parts = sign === "-" || sign === "+" ? str4.substring(1) : str4;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str4, _onError, { intAsBigInt }) => parseSexagesimal(str4, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str4) => parseSexagesimal(str4, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str4) {
        const match = str4.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day2, hour, minute, second2] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day2, hour || 0, minute || 0, second2 || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge2 = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge2.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge2 = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge2.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge2.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge2.merge) ? schemaTags.concat(merge2.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key2) => key2 !== "yaml11").map((key2) => JSON.stringify(key2)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge2.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key2) => JSON.stringify(key2)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge: merge2, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge2);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify3 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify3.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify3.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify3.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version: version2 } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version2 = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version: version2 });
        this.setSchema(version2, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name2) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name2 || prev.has(name2) ? anchors.findNewAnchor(name2 || "a", prev) : name2;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key2, value, options = {}) {
        const k = this.createNode(key2, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key2) {
        return assertCollection(this.contents) ? this.contents.delete(key2) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key2, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key2, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key2) {
        return identity.isCollection(this.contents) ? this.contents.has(key2) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key2, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key2], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key2, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version2, options = {}) {
        if (typeof version2 === "number")
          version2 = String(version2);
        let opt;
        switch (version2) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version2;
            else
              this.directives = new directives.Directives({ version: version2 });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version2);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name2, pos, code, message) {
        super();
        this.name = name2;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line: line2, col } = error.linePos[0];
      error.message += ` at line ${line2}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line2 - 1], lc.lineStarts[line2]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line2 > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line2 - 2], lc.lineStarts[line2 - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line2 && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens2, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found2 = null;
      let start = null;
      for (const token of tokens2) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found2 || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found2)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found2 = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last2 = tokens2[tokens2.length - 1];
      const end = last2 ? last2.offset + last2.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found: found2,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key2) {
      if (!key2)
        return null;
      switch (key2.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key2.source.includes("\n"))
            return true;
          if (key2.end) {
            for (const st of key2.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key2.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search2) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search2));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key: key2, sep: sep3, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key2 ?? sep3?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key2) {
            if (key2.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key2 && key2.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep3) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key2)) {
            onError(key2 ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key2 ? composeNode(ctx, key2, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key2, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep3 ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key2 || key2.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep3, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep3 = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep3 + cb;
              sep3 = "";
              break;
            }
            case "newline":
              if (comment)
                sep3 += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap5 = fc.start.source === "{";
      const fcName = isMap5 ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap5 ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key: key2, sep: sep3, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key2 ?? sep3?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep3 && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap5 && ctx.options.strict && utilContainsNewline.containsNewline(key2))
            onError(
              key2,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap5 && !sep3 && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep3, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key2 ? composeNode(ctx, key2, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key2))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep3 ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap5 && !props.found && ctx.options.strict) {
              if (sep3)
                for (const st of sep3) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep3, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap5) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap5 ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name2 = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name2} must end with a ${expectedEnd}` : `${name2} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep3 = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep3 + indent.slice(trimIndent) + content;
          sep3 = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep3 === " ")
            sep3 = "\n";
          else if (!prevMoreIndented && sep3 === "\n")
            sep3 = "\n\n";
          value += sep3 + indent.slice(trimIndent) + content;
          sep3 = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep3 === "\n")
            value += "\n";
          else
            sep3 = "\n";
        } else {
          value += sep3 + content;
          sep3 = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first2 = split[0];
      const m = first2.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first2.slice(m[1].length)] : ["", first2];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line2 = /(.*?)\r?\n/sy;
      let match = line2.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep3 = " ";
      let pos = line2.lastIndex;
      while (match = line2.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep3 === "\n")
            res += sep3;
          else
            sep3 = "\n";
        } else {
          res += sep3 + lm;
          sep3 = " ";
        }
        pos = line2.lastIndex;
      }
      const last2 = /[ \t]*(.*)/sy;
      last2.lastIndex = pos;
      match = last2.exec(source);
      return res + sep3 + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens2, forceDoc = false, endOffset = -1) {
        for (const token of tokens2)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key2 of Object.keys(token))
          if (key2 !== "type" && key2 !== "offset")
            delete token[key2];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key2 of Object.keys(token))
            if (key2 !== "type" && key2 !== "offset")
              delete token[key2];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify3 = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key: key2, sep: sep3, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key2)
        res += stringifyToken(key2);
      if (sep3)
        for (const st of sep3)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify3;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field2, index] of path) {
        const tok = item?.[field2];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field2 = path[path.length - 1][0];
      const coll = parent?.[field2];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field2 of ["key", "value"]) {
        const token = item[field2];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field2, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field2 === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar3 = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar3;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line2 = this.getLine();
        if (line2 === null)
          return this.setNext("stream");
        if (line2[0] === cst.BOM) {
          yield* this.pushCount(1);
          line2 = line2.substring(1);
        }
        if (line2[0] === "%") {
          let dirEnd = line2.length;
          let cs = line2.indexOf("#");
          while (cs !== -1) {
            const ch = line2[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line2.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line2[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line2.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line2.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line2 = this.getLine();
        if (line2 === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line2[n]) {
          case "#":
            yield* this.pushCount(line2.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line2.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line2 = this.getLine();
        if (line2 === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line2[0] !== "#" || indent === 0 && (line2.startsWith("---") || line2.startsWith("...")) && isEmpty(line2[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line2[0] === "]" || line2[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line2[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line2[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line2.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low2 = 0;
          let high = this.lineStarts.length;
          while (low2 < high) {
            const mid = low2 + high >> 1;
            if (this.lineStarts[mid] < offset)
              low2 = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low2] === offset)
            return { line: low2 + 1, col: 1 };
          if (low2 === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low2 - 1];
          return { line: low2, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list4, type) {
      for (let i = 0; i < list4.length; ++i)
        if (list4[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list4) {
      for (let i = 0; i < list4.length; ++i) {
        switch (list4[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last2 = token.items[token.items.length - 1];
            if (last2 && !last2.sep && !last2.value && last2.start.length > 0 && findNonEmptyIndex(last2.start) === -1 && (token.indent === 0 || last2.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last2.start;
              else
                top.items.push({ start: last2.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep3;
          if (scalar.end) {
            sep3 = scalar.end;
            sep3.push(this.sourceToken);
            delete scalar.end;
          } else
            sep3 = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep: sep3 }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last2 = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last2?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key2 = it.key;
                  const sep3 = it.sep;
                  sep3.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key: key2, sep: sep3 }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last2 = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last2?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep3 = fc.end.splice(1, fc.end.length);
            sep3.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep: sep3 }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log2 = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument4(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse4(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument4(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log2.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify3(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse4;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument4;
    exports.stringify = stringify3;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// dist/src/cli.js
import { existsSync as existsSync7, mkdirSync as mkdirSync5, readFileSync as readFileSync8, readdirSync as readdirSync4, statSync as statSync4, writeFileSync as writeFileSync7 } from "node:fs";
import { dirname as dirname4, join as join11, resolve as resolve5 } from "node:path";
import { parseArgs } from "node:util";

// dist/src/load.js
var import_yaml = __toESM(require_dist(), 1);
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

// dist/src/model.js
var TRUST_WORDS = {
  read: "Read from the code",
  reviewed: "Reviewed",
  "single-source": "Single source",
  unreviewed: "Unreviewed",
  inferred: "Inferred",
  "needs-recheck": "Needs re-check",
  "known-false": "Known false"
};
var TRUST_ORDER = ["known-false", "inferred", "needs-recheck", "unreviewed", "single-source", "reviewed", "read"];
var LAYERS = [
  { id: "objectives", label: "Objectives", question: "Why does the business want this?" },
  { id: "roles", label: "Roles", question: "Who needs it?" },
  { id: "use_cases", label: "Use cases", question: "What do they do?" },
  { id: "implementation", label: "Implementation", question: "How is it built, and where does it run?" },
  { id: "rules_and_concepts", label: "Rules and concepts", question: "What must hold, and what do the words mean?" }
];
var RENAMED_LAYERS = { behaviors: "use_cases", terms: "rules_and_concepts" };
var CORE_NODE_TYPES = [
  { id: "objective", layer: "objectives", label: "Objective", plural: "Objectives", required: ["summary"] },
  { id: "persona", layer: "roles", label: "Persona", plural: "Personas", required: ["summary"] },
  { id: "use_case", layer: "use_cases", label: "Use case", plural: "Use cases", required: ["summary"] },
  // An app is what a user would name: a site, a portal, an API outside developers call. People also say "system".
  // It groups use cases and code sideways; the why chain still runs from code straight to the use case it realizes.
  { id: "app", layer: "implementation", label: "App", plural: "Apps", required: ["summary"] },
  { id: "implementation", layer: "implementation", label: "Code", plural: "Code", required: ["summary"] },
  { id: "integration", layer: "implementation", label: "Third party", plural: "Third parties", required: ["summary"] },
  // A server is a machine or hosting service apps and code run on. It sits below the code that runs on it, so a
  // server traces up to why it exists, and a change to it reaches the code and people above.
  { id: "server", layer: "implementation", label: "Server", plural: "Servers", required: ["summary"] },
  // A database is where apps and code keep their data: one per logical database, not per table and not per instance
  // (the instance is a server). It sits below the code that uses it, so it traces up through every app that shares it.
  { id: "database", layer: "implementation", label: "Database", plural: "Databases", required: ["summary"] },
  { id: "rule", layer: "rules_and_concepts", label: "Rule", plural: "Rules", required: ["statement"] },
  { id: "concept", layer: "rules_and_concepts", label: "Concept", plural: "Concepts", required: ["definition"] }
];
var CORE_LINK_TYPES = [
  { id: "advances", from: ["use_case"], to: ["objective"], up: "forward", verb: "advance" },
  { id: "serves", from: ["use_case"], to: ["persona"], up: "forward", verb: "serve" },
  { id: "refines", from: ["use_case"], to: ["use_case"], up: "forward", verb: "refine" },
  // Sideways: the later use case starts from what the earlier one left, often in another app. See src/sequence.ts.
  { id: "comes_after", from: ["use_case"], to: ["use_case"], up: "none", verb: "come after" },
  { id: "realizes", from: ["implementation"], to: ["use_case"], up: "forward", verb: "realize" },
  { id: "constrains", from: ["rule"], to: ["use_case"], up: "forward", verb: "constrain" },
  { id: "enforces", from: ["implementation"], to: ["rule"], up: "forward", verb: "enforce" },
  { id: "about", from: ["rule"], to: ["concept"], up: "reverse", verb: "concern" },
  { id: "implements", from: ["implementation"], to: ["concept"], up: "forward", verb: "implement" },
  { id: "depends_on", from: ["implementation"], to: ["implementation", "integration"], up: "reverse", verb: "depend on" },
  { id: "relates_to", from: ["concept", "rule"], to: ["concept", "rule"], up: "none", verb: "relate to" },
  // Sideways on purpose: an app is an index over use cases and code, not a step every claim has to pass through.
  { id: "happens_in", from: ["use_case"], to: ["app"], up: "none", verb: "happen in" },
  { id: "part_of", from: ["implementation"], to: ["app"], up: "none", verb: "belong to" },
  // Points down: the server is under what runs on it. An app can run on a server before anyone has mapped its code.
  { id: "runs_on", from: ["app", "implementation", "database"], to: ["server"], up: "reverse", verb: "run on" },
  // Points down too: the database is under what uses it. An app can use one before anyone has mapped its code.
  { id: "uses", from: ["app", "implementation"], to: ["database"], up: "reverse", verb: "use" },
  // Sideways: sharing data with code that serves someone doesn't give code a reason to exist, so these stay out of the
  // why chain and coverage. The concept is the business data ("Standing order"), never a table. See src/data.ts.
  { id: "reads", from: ["app", "implementation"], to: ["concept"], up: "none", verb: "read" },
  { id: "writes", from: ["app", "implementation"], to: ["concept"], up: "none", verb: "write" }
];
var STATUSES = ["proposed", "confirmed", "contradicted", "stale"];
var EVIDENCE = ["stated", "observed", "inferred"];
var GAP_KINDS = ["question", "report", "why"];
var CATEGORIES = [
  { id: "business", label: "Business questions" },
  { id: "technical", label: "Technical questions" }
];
var UNSORTED_LABEL = "Not sorted yet";
var isWhy = (x) => x.kind === "why" || !!x.guess;
var isInferred = (n) => n.review.evidence === "inferred";
var isRead = (type) => type === "implementation" || type === "integration";
var isDecided = (source) => source.startsWith("answer:");
function trustOf(n) {
  if (n.status === "contradicted")
    return "known-false";
  if (n.status === "stale")
    return "needs-recheck";
  if (isRead(n.type))
    return "read";
  if (n.status === "confirmed")
    return n.review.bypass ? "single-source" : "reviewed";
  if (n.review.evidence === "inferred")
    return "inferred";
  return n.review.sources?.some(isDecided) ? "single-source" : "unreviewed";
}
var SERVER_FIELDS = ["os", "platform", "hosting"];
var DATABASE_FIELDS = ["engine"];
var SUBSTANTIVE_FIELDS = ["title", "summary", "statement", "definition", "goal", "measure", "rationale", "applies_when", "caveats", "repo", "paths", "library", "endpoints", "calls", "hosts", "environment", ...SERVER_FIELDS, ...DATABASE_FIELDS];

// dist/src/fields.js
var NODE_FIELDS = [
  "id",
  "type",
  "title",
  "status",
  "review",
  "links",
  "owner",
  "notes",
  "note",
  "also_called",
  "summary",
  "goal",
  "measure",
  "statement",
  "rationale",
  "applies_when",
  "caveats",
  "definition",
  "steps",
  "traffic",
  "repo",
  "paths",
  "library",
  "endpoints",
  "calls",
  "hosts",
  "environment",
  "os",
  "platform",
  "hosting",
  "engine",
  "replaces",
  "distinct_from"
];
var REVIEW_FIELDS = ["author", "reviewed_by", "sources", "bypass", "verified_at", "stamp", "evidence"];
var LINK_FIELDS = ["to", "type", "status", "note", "evidence", "stamp", "at"];
var GAP_FIELDS = ["id", "kind", "category", "question", "found", "options", "guess", "answer", "route_to", "about", "raised_by", "sources", "notes", "status"];
var OPTION_FIELDS = ["says", "more", "said_by", "code", "rule"];
var ANSWER_FIELDS = ["option", "says", "agreed", "why", "by", "on", "code"];
var READING_FIELDS = ["of", "read", "commits", "nothing_in", "steps", "traffic"];
var HOLDS_BACK = /* @__PURE__ */ new Set(["status", "review", "links", "review.evidence", "links[].status", "links[].evidence", "steps[].evidence"]);
var plain = (k) => k.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/-/g, "_").toLowerCase();
function slips(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++)
    d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const swap = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + swap);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
function nearest(name2, known) {
  const p = plain(name2);
  const close = known.map((k) => ({ k, n: slips(p, k) })).sort((a, b) => a.n - b.n)[0];
  return close && close.n <= (p.length > 5 ? 2 : 1) ? close.k : void 0;
}
function unreadIn(keys, known, at = "", inReview) {
  const open = known.filter((k) => !keys.includes(k));
  return keys.filter((k) => !known.includes(k) && !k.startsWith("x-")).map((k) => {
    const near = nearest(k, open), p = plain(k);
    const moved = !near && inReview && REVIEW_FIELDS.includes(p) && !inReview.includes(p) ? `review.${p}` : void 0;
    const meant = near ? at + near : moved;
    return { path: at + k, ...meant ? { meant } : {}, holdsBack: !!meant && HOLDS_BACK.has(meant) };
  });
}
var keysOf = (v) => v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v) : [];
function unreadInNode(doc, extra = []) {
  const links2 = Array.isArray(doc.links) ? doc.links : [];
  return [
    ...unreadIn(keysOf(doc), [...NODE_FIELDS, ...extra], "", keysOf(doc.review)),
    ...unreadIn(keysOf(doc.review), REVIEW_FIELDS, "review."),
    ...links2.flatMap((l) => unreadIn(keysOf(l), LINK_FIELDS, "links[]."))
  ];
}
var unreadInGap = (doc) => [
  ...unreadIn(keysOf(doc), GAP_FIELDS),
  ...(Array.isArray(doc.options) ? doc.options : []).flatMap((o) => unreadIn(keysOf(o), OPTION_FIELDS, "options[].")),
  ...unreadIn(keysOf(doc.answer), ANSWER_FIELDS, "answer.")
].map((u) => ({ ...u, holdsBack: false }));
var unreadInReading = (doc) => unreadIn(keysOf(doc), READING_FIELDS).map((u) => ({ ...u, holdsBack: false }));
function unreadMessage(u, others) {
  const also = others ? ` It is in ${others} other file${others === 1 ? "" : "s"} too.` : "";
  if (u.holdsBack)
    return `Orbit doesn't read \`${u.path}\`. Did you mean \`${u.meant}\`? Without it this looks more trusted than it is.${also}`;
  if (u.meant)
    return `Orbit doesn't read \`${u.path}\`. Did you mean \`${u.meant}\`?${also}`;
  const own = u.path.replace(/[^.]*$/, (name2) => `x-${name2}`);
  return `Orbit doesn't read \`${u.path}\`, so agents never see it and changing it asks for no review. If it is a field of your own, call it \`${own}\`.${also}`;
}

// dist/src/load.js
var diskSource = (root) => ({
  list(dir) {
    const abs = join(root, dir);
    if (!existsSync(abs))
      return [];
    const out = [];
    const walk = (d) => {
      for (const name2 of readdirSync(d).sort()) {
        const p = join(d, name2);
        if (statSync(p).isDirectory())
          walk(p);
        else
          out.push(relative(root, p).split(sep).join("/"));
      }
    };
    walk(abs);
    return out;
  },
  read: (p) => readFileSync(join(root, p), "utf8"),
  exists: (p) => existsSync(join(root, p))
});
var isYaml = (p) => /\.ya?ml$/i.test(p);
var asString = (v) => typeof v === "string" ? v : v == null ? void 0 : String(v);
var asStrings = (v) => Array.isArray(v) ? v.map(String) : v == null ? [] : [String(v)];
var isRaw = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var asDay = (v) => v instanceof Date ? v.toISOString().slice(0, 10) : asString(v) ?? "";
var asStamp = (v) => isRaw(v) ? { by: asString(v.by) ?? "", on: asDay(v.on) } : void 0;
var asOptions = (v) => (Array.isArray(v) ? v.filter(isRaw) : []).map((o) => ({
  says: asString(o.says) ?? "",
  ...o.more == null ? {} : { more: asString(o.more) },
  said_by: asStrings(o.said_by),
  code: asStrings(o.code),
  ...o.rule == null ? {} : { rule: asString(o.rule) }
}));
var asAnswer = (v) => isRaw(v) ? {
  ...typeof v.option === "number" ? { option: v.option } : {},
  ...v.says == null ? {} : { says: asString(v.says) },
  ...v.agreed === true ? { agreed: true } : {},
  ...v.why == null ? {} : { why: asString(v.why) },
  ...v.by == null ? {} : { by: asString(v.by) },
  on: asDay(v.on),
  code: asStrings(v.code)
} : void 0;
var CONFIG = "orbit.config.yaml";
function configLayer(type, named2, problems) {
  if (named2 === void 0)
    return "use_cases";
  if (LAYERS.some((l) => l.id === named2))
    return named2;
  const now = RENAMED_LAYERS[named2];
  if (now) {
    problems.push({ level: "warning", file: CONFIG, message: `Type \`${type}\` names layer \`${named2}\`, which is now called \`${now}\`. Change it in the config; the old name still works for now.` });
    return now;
  }
  problems.push({ level: "error", file: CONFIG, message: `Type \`${type}\` names layer \`${named2}\`, which isn't a layer. Use one of: ${LAYERS.map((l) => l.id).join(", ")}.` });
  return "use_cases";
}
function readConfig(src, problems) {
  let raw = {};
  for (const name2 of ["orbit.config.yaml", "orbit.config.yml"]) {
    if (src.exists(name2)) {
      try {
        raw = (0, import_yaml.parse)(src.read(name2)) ?? {};
      } catch (e) {
        problems.push({ level: "error", file: name2, message: `Cannot parse config: ${e.message}` });
      }
      break;
    }
  }
  const types = [...CORE_NODE_TYPES];
  for (const t of raw.types ?? []) {
    const id = asString(t.id);
    if (!id)
      continue;
    const def = {
      id,
      layer: configLayer(id, asString(t.layer), problems),
      label: asString(t.label) ?? id,
      plural: asString(t.plural) ?? `${asString(t.label) ?? id}s`,
      required: asStrings(t.required)
    };
    const i = types.findIndex((x) => x.id === id);
    if (i >= 0)
      types[i] = def;
    else
      types.push(def);
  }
  const links2 = [...CORE_LINK_TYPES];
  for (const l of raw.links ?? []) {
    const id = asString(l.id);
    if (!id)
      continue;
    const def = {
      id,
      from: asStrings(l.from),
      to: asStrings(l.to),
      up: asString(l.up) ?? "none",
      verb: asString(l.verb) ?? id.replace(/_/g, " ")
    };
    const i = links2.findIndex((x) => x.id === id);
    if (i >= 0)
      links2[i] = def;
    else
      links2.push(def);
  }
  const review = raw.review ?? {};
  const addresses = raw.web_addresses && typeof raw.web_addresses === "object" ? raw.web_addresses : {};
  const web_addresses = {};
  for (const [k, v] of Object.entries(addresses))
    if (typeof v === "string" && v.trim())
      web_addresses["/" + k.replace(/^\/+|\/+$/g, "")] = v.trim();
  return {
    web_addresses,
    name: asString(raw.name) ?? "Knowledge map",
    types,
    links: links2,
    review: {
      require_source: review.require_source !== false,
      require_reviewer: review.require_reviewer !== false
    }
  };
}
function toNode(file, doc, problems) {
  const id = asString(doc.id);
  const type = asString(doc.type);
  if (!id || !type) {
    problems.push({ level: "error", file, message: "Every node needs an `id` and a `type`." });
    return null;
  }
  const r = doc.review ?? {};
  const review = {
    author: asString(r.author),
    reviewed_by: asStrings(r.reviewed_by),
    sources: asStrings(r.sources),
    bypass: asString(r.bypass),
    verified_at: asString(r.verified_at),
    stamp: asStamp(r.stamp),
    evidence: asString(r.evidence)
  };
  const links2 = [];
  const rawLinks = doc.links;
  if (rawLinks != null && !Array.isArray(rawLinks)) {
    problems.push({ level: "error", file, id, message: "`links` must be a list." });
  }
  for (const l of Array.isArray(rawLinks) ? rawLinks : []) {
    links2.push({
      to: asString(l?.to) ?? "",
      type: asString(l?.type) ?? "",
      status: asString(l?.status) ?? "proposed",
      note: asString(l?.note),
      evidence: asString(l?.evidence),
      stamp: asStamp(l?.stamp),
      ...l?.at == null ? {} : { at: asStrings(l.at) }
    });
  }
  const fields = {};
  for (const [k, v] of Object.entries(doc)) {
    if (!["id", "type", "title", "status", "review", "links"].includes(k))
      fields[k] = v;
  }
  return {
    id,
    type,
    title: asString(doc.title) ?? "",
    status: asString(doc.status) ?? "proposed",
    review,
    links: links2,
    fields,
    file
  };
}
function readReadings(src, nodes, unread, problems) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const file of src.list("read").filter(isYaml)) {
    const err = (message, id) => problems.push({ level: "error", file, ...id ? { id } : {}, message });
    let doc;
    try {
      doc = (0, import_yaml.parse)(src.read(file));
    } catch (e) {
      err(`Cannot parse YAML: ${e.message.split("\n")[0]}`);
      continue;
    }
    const of = isRaw(doc) ? asString(doc.of) : void 0;
    if (!isRaw(doc) || !of) {
      err("A reading needs `of`: the use case it is about, like `of: use_case:place-standing-order`.");
      continue;
    }
    const n = byId.get(of);
    if (n?.type !== "use_case") {
      err(n ? `This is about ${of}, which isn't a use case. Only a use case has a reading.` : `This is about "${of}", which isn't on the map. If the use case was renamed or merged, rename this file and its \`of\` too.`);
      continue;
    }
    if (n.reading) {
      err(`${of} is already read in ${n.reading.file}. Keep the later of the two.`, of);
      continue;
    }
    const commits = {};
    for (const [repo, commit] of Object.entries(isRaw(doc.commits) ? doc.commits : {}))
      commits[repo] = typeof commit === "string" ? commit : "";
    n.reading = { of, on: asDay(doc.read), commits, nothing_in: asStrings(doc.nothing_in), steps: doc.steps, traffic: doc.traffic, file };
    unread.push(...unreadInReading(doc).map((u) => ({ ...u, file, id: of, type: "reading" })));
  }
}
function loadFrom(src, root) {
  const problems = [];
  const config = readConfig(src, problems);
  const nodes = [];
  const unread = [];
  const required = config.types.flatMap((t) => t.required);
  for (const file of src.list("nodes").filter(isYaml)) {
    let doc;
    try {
      doc = (0, import_yaml.parse)(src.read(file));
    } catch (e) {
      problems.push({ level: "error", file, message: `Cannot parse YAML: ${e.message.split("\n")[0]}` });
      continue;
    }
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      problems.push({ level: "error", file, message: "A node file must hold one YAML mapping." });
      continue;
    }
    const n = toNode(file, doc, problems);
    if (!n)
      continue;
    nodes.push(n);
    unread.push(...unreadInNode(doc, required).map((u) => ({ ...u, file, id: n.id, type: n.type })));
  }
  readReadings(src, nodes, unread, problems);
  const gaps = [];
  for (const file of src.list("gaps").filter(isYaml)) {
    try {
      const g = (0, import_yaml.parse)(src.read(file));
      const id = asString(g?.id);
      const question = asString(g?.question);
      if (!id || !question) {
        problems.push({ level: "error", file, message: "A gap needs an `id` and a `question`." });
        continue;
      }
      const kind = asString(g.kind) ?? "question";
      if (!GAP_KINDS.includes(kind)) {
        problems.push({ level: "error", file, id, message: `A gap's \`kind\` is "question", "report" or "why"; got "${kind}".` });
      }
      const category = asString(g.category);
      if (category && !CATEGORIES.some((c) => c.id === category)) {
        problems.push({ level: "error", file, id, message: `A question's \`category\` is "business" (how people work) or "technical" (how it is built and where it runs); got "${category}".` });
      }
      gaps.push({
        id,
        kind: GAP_KINDS.includes(kind) ? kind : "question",
        category: CATEGORIES.find((c) => c.id === category)?.id,
        question,
        found: asString(g.found),
        options: asOptions(g.options),
        guess: asString(g.guess),
        answer: asAnswer(g.answer),
        route_to: asString(g.route_to),
        about: asStrings(g.about),
        raised_by: asString(g.raised_by),
        sources: asStrings(g.sources),
        notes: asString(g.notes),
        status: asString(g.status) === "answered" ? "answered" : "open",
        file
      });
      unread.push(...unreadInGap(g).map((u) => ({ ...u, file, id, type: "gap" })));
    } catch (e) {
      problems.push({ level: "error", file, message: `Cannot parse YAML: ${e.message.split("\n")[0]}` });
    }
  }
  return { root, config, nodes, gaps, unread, problems };
}
var load = (root) => loadFrom(diskSource(root), root);

// dist/src/glob.js
function globToRegExp(glob) {
  let re = "";
  const g = glob.replace(/\\/g, "/").replace(/^\.\//, "");
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        const slash = g[i + 2] === "/";
        re += slash ? "(?:.*/)?" : ".*";
        i += slash ? 2 : 1;
      } else
        re += "[^/]*";
    } else if (c === "?")
      re += "[^/]";
    else
      re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}
var matchesAny = (path, globs) => {
  const p = path.replace(/\\/g, "/").replace(/^\.\//, "");
  return globs.some((g) => globToRegExp(g).test(p) || globToRegExp(g.replace(/\/\*\*$/, "")).test(p));
};

// dist/src/apps.js
var APP_LINKS = /* @__PURE__ */ new Set(["happens_in", "part_of"]);
var live = (g, id) => g.edgesOf(id).filter((e) => APP_LINKS.has(e.type) && e.status !== "contradicted");
var byTitle = (a, b) => a.title.localeCompare(b.title);
function appsOf(g, id) {
  return live(g, id).filter((e) => e.from === id).map((e) => g.byId.get(e.to)).filter(Boolean).sort(byTitle);
}
function membersOf(g, appId) {
  const ends2 = live(g, appId).filter((e) => e.to === appId).map((e) => g.byId.get(e.from)).filter(Boolean).sort(byTitle);
  return { useCases: ends2.filter((n) => n.type === "use_case"), code: ends2.filter((n) => n.type !== "use_case") };
}
var THROUGH = {
  use_case: ["implementation"],
  rule: ["use_case", "implementation"],
  persona: ["use_case"],
  concept: ["app", "implementation", "rule"]
};
function appsNear(g, id) {
  const n = g.byId.get(id);
  if (!n || n.type === "app")
    return n ? [n] : [];
  const own = appsOf(g, id);
  if (own.length)
    return own;
  return g.edgesOf(id).filter((e) => e.status !== "contradicted").map((e) => e.from === id ? e.to : e.from).filter((x) => THROUGH[n.type]?.includes(g.byId.get(x)?.type ?? "")).flatMap((x) => appsNear(g, x));
}
function appOwner(g, id) {
  const owners = new Set(appsNear(g, id).map((a) => field(a, "owner")).filter((o) => !!o));
  return owners.size === 1 ? [...owners][0] : void 0;
}

// dist/src/servers.js
var byTitle2 = (a, b) => a.title.localeCompare(b.title);
var live2 = (g, id) => g.edgesOf(id).filter((e) => e.type === "runs_on" && g.follows(e, id));
function serversOf(g, id) {
  return live2(g, id).filter((e) => e.from === id).map((e) => g.byId.get(e.to)).filter(Boolean).sort(byTitle2);
}
function runningOn(g, serverId) {
  const here = live2(g, serverId).filter((e) => e.to === serverId).map((e) => g.byId.get(e.from)).filter(Boolean);
  const code = here.filter((n) => n.type === "implementation").sort(byTitle2);
  const apps = /* @__PURE__ */ new Map();
  for (const n of here)
    if (n.type === "app")
      apps.set(n.id, n);
  for (const c of code)
    for (const a of appsOf(g, c.id))
      apps.set(a.id, a);
  return { apps: [...apps.values()].sort(byTitle2), code, databases: here.filter((n) => n.type === "database").sort(byTitle2) };
}

// dist/src/databases.js
var byTitle3 = (a, b) => a.title.localeCompare(b.title);
var live3 = (g, id) => g.edgesOf(id).filter((e) => e.type === "uses" && g.follows(e, id));
function databasesOf(g, id) {
  const out = /* @__PURE__ */ new Map();
  const own = (x) => live3(g, x).filter((e) => e.from === x).map((e) => g.byId.get(e.to)).filter((n) => !!n);
  for (const d of own(id))
    out.set(d.id, d);
  if (g.byId.get(id)?.type === "app") {
    for (const e of g.edgesOf(id))
      if (e.type === "part_of" && e.to === id && g.follows(e, id))
        for (const d of own(e.from))
          out.set(d.id, d);
  }
  return [...out.values()].sort(byTitle3);
}
function usersOf(g, dbId) {
  const here = live3(g, dbId).filter((e) => e.to === dbId).map((e) => g.byId.get(e.from)).filter(Boolean);
  const code = here.filter((n) => n.type === "implementation").sort(byTitle3);
  const apps = /* @__PURE__ */ new Map();
  for (const n of here)
    if (n.type === "app")
      apps.set(n.id, n);
  for (const c of code)
    for (const a of isLibrary(c) ? appsBuilding(g, c.id) : appsOf(g, c.id))
      apps.set(a.id, a);
  return { apps: [...apps.values()].sort(byTitle3), code, servers: serversOf(g, dbId) };
}

// dist/src/calls.js
var METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "*"];
var PARAM = /^(\{[^}]*\}|:[A-Za-z_]\w*|\*|<[^>]*>)$/;
function parseRoute(text5) {
  const m = /^\s*([A-Za-z*]+)\s+(\S+)\s*$/.exec(text5);
  if (!m)
    return void 0;
  const method = m[1].toUpperCase();
  if (!METHODS.includes(method))
    return void 0;
  let path = m[2];
  let host;
  const abs = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)(.*)$/i.exec(path);
  if (abs) {
    host = abs[1].toLowerCase();
    path = abs[2] || "/";
  }
  path = path.replace(/[?#].*$/, "").replace(/^~/, "");
  if (!path.startsWith("/"))
    return void 0;
  const segments = path.split("/").filter(Boolean).map((s) => PARAM.test(s) || /^\$?\{.*\}$/.test(s) ? "{}" : s.toLowerCase());
  return { route: { method, segments, text: `${method} ${m[2]}` }, host };
}
var endpointsOf = (n) => fieldList(n, "endpoints").map((t) => parseRoute(t)?.route).filter((r) => !!r);
var str = (v) => typeof v === "string" && v.trim() ? v.trim() : void 0;
function callsOf(n) {
  const v = n.fields.calls;
  const items = Array.isArray(v) ? v : [];
  const out = [];
  for (const it of items) {
    const rec = typeof it === "string" ? { call: it } : it ?? {};
    const parsed = str(rec.call) ? parseRoute(rec.call) : void 0;
    if (!parsed)
      continue;
    out.push({ route: parsed.route, at: str(rec.at), host: str(rec.host) ?? parsed.host });
  }
  return out;
}
function callFieldProblems(n) {
  const out = [];
  const bad = (what, t) => out.push(`${what} "${String(t)}" is not a request. Write the method and the path, like "POST /orders/{id}".`);
  const { endpoints, calls, hosts } = n.fields;
  if (endpoints != null) {
    if (!["implementation", "integration"].includes(n.type))
      out.push("Only code and third parties serve `endpoints`.");
    if (!Array.isArray(endpoints))
      out.push("`endpoints` must be a list.");
    else
      for (const e of endpoints)
        if (typeof e !== "string" || !parseRoute(e))
          bad("Endpoint", e);
  }
  if (calls != null) {
    if (n.type !== "implementation")
      out.push("Only code makes `calls`.");
    if (!Array.isArray(calls))
      out.push("`calls` must be a list.");
    else
      for (const c of calls) {
        const t = typeof c === "string" ? c : c?.call;
        if (t == null)
          out.push('Each entry in `calls` needs `call`: the method and path, like "GET /orders/{id}".');
        else if (typeof t !== "string" || !parseRoute(t))
          bad("Call", t);
      }
  }
  if (hosts != null) {
    if (!["implementation", "integration", "app", "server"].includes(n.type))
      out.push("Only code, third parties, apps and servers have `hosts`.");
    if (!Array.isArray(hosts))
      out.push("`hosts` must be a list of addresses or config keys.");
  }
  return out;
}
var FILLER = /* @__PURE__ */ new Set(["api", "rest", "public", "internal", "external", "service", "services"]);
var isFiller = (s) => FILLER.has(s) || /^v\d+(\.\d+)?$/.test(s);
var COMMON = /* @__PURE__ */ new Set(["health", "healthz", "ready", "live", "ping", "status", "metrics", "version", "info", "login", "logout", "token", "auth", "me", "swagger", "index", "search"]);
var segMatch = (call, endpoint) => endpoint === "{}" || call === endpoint;
function routeMatch(call, endpoint) {
  if (call.method !== endpoint.method && call.method !== "*" && endpoint.method !== "*")
    return void 0;
  const extra = call.segments.length - endpoint.segments.length;
  if (extra < 0)
    return void 0;
  const tail2 = call.segments.slice(extra);
  if (!tail2.every((s, i) => segMatch(s, endpoint.segments[i])))
    return void 0;
  const literal = tail2.filter((s, i) => s !== "{}" && endpoint.segments[i] !== "{}");
  if (extra && !literal.length)
    return void 0;
  return { dropped: call.segments.slice(0, extra), literal };
}
var HOST_FILLER = /* @__PURE__ */ new Set(["config", "env", "https", "http", "www", "com", "net", "org", "example", "internal", "local", "localhost", "api", "base", "url", "uri", "host", "address", "endpoint", "service", "client", "prod", "production", "dev", "staging", "test", "qa", "uat"]);
var nameWords = (s) => new Set(s.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !HOST_FILLER.has(w)).map((w) => w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
function hostsOf(g, n) {
  const own = [n, ...appsOf(g, n.id)];
  const out = own.flatMap((x) => fieldList(x, "hosts").map((h) => ({ host: h.toLowerCase() })));
  const servers = /* @__PURE__ */ new Map();
  for (const x of own)
    for (const s of serversOf(g, x.id))
      servers.set(s.id, s);
  for (const s of servers.values())
    for (const h of fieldList(s, "hosts"))
      out.push({ host: h.toLowerCase(), server: s });
  return out;
}
var namesOf = (g, n) => [n.title, field(n, "repo") ?? "", ...appsOf(g, n.id).flatMap((a) => [a.title, ...fieldList(a, "also_called")])].filter(Boolean);
var dependsOn = (g, from2, to) => g.edgesOf(from2).find((e) => e.from === from2 && e.to === to && e.type === "depends_on");
function matchCalls(g, limit = 20) {
  const servers = g.nodes.filter((n) => n.status !== "contradicted" && endpointsOf(n).length);
  const hostOwner = /* @__PURE__ */ new Map();
  for (const n of g.nodes)
    for (const { host, server } of hostsOf(g, n)) {
      const m = hostOwner.get(host) ?? /* @__PURE__ */ new Map();
      if (!m.has(n.id) || !server)
        m.set(n.id, server);
      hostOwner.set(host, m);
    }
  const report = { candidates: [], linked: [], unknown: [], tooCommon: [], rejected: 0 };
  for (const caller of g.ofType("implementation")) {
    if (caller.status === "contradicted")
      continue;
    for (const call of callsOf(caller)) {
      const host = call.host?.toLowerCase();
      const ownerMap = host ? hostOwner.get(host) : void 0;
      const owners = ownerMap ? [...ownerMap.keys()] : [];
      const found2 = [];
      for (const server of servers) {
        if (server.id === caller.id)
          continue;
        if (owners.length && !owners.includes(server.id))
          continue;
        let best;
        for (const ep of endpointsOf(server)) {
          const m = routeMatch(call.route, ep);
          if (m && (!best || m.literal.length - m.dropped.length > best.m.literal.length - best.m.dropped.length))
            best = { ep, m };
        }
        if (best) {
          const { ep, m } = best;
          const reasons = [];
          let rank3 = 0;
          let hosted = false;
          const telling = m.literal.filter((s) => !isFiller(s) && !COMMON.has(s));
          if (owners.includes(server.id)) {
            const via = ownerMap?.get(server.id);
            reasons.push(via ? `It goes to ${call.host}, which is ${via.title}'s, and ${server.title} runs there.` : `It goes to ${call.host}, which is recorded as ${server.title}'s.`);
            rank3 += 10;
            hosted = true;
          } else if (call.host) {
            const hw = nameWords(call.host);
            const hit = namesOf(g, server).find((name2) => [...nameWords(name2)].some((w) => hw.has(w)));
            if (hit) {
              reasons.push(`Its host, ${call.host}, sounds like ${hit}.`);
              rank3 += 4;
              hosted = true;
            } else
              reasons.push(`Its host, ${call.host}, isn't tied to anything on the map yet.`);
          }
          const on = telling.length ? `, including ${telling.map((s) => `"${s}"`).join(" and ")}` : "";
          reasons.push(`The path matches ${ep.text}${on}.`);
          rank3 += telling.length;
          if (m.dropped.length) {
            reasons.push(`That is once the leading /${m.dropped.join("/")} is taken as part of the base address.`);
            rank3 -= 1;
          }
          found2.push({ m: { from: caller.id, call, to: server.id, endpoint: ep, reasons, rank: rank3 }, hosted, telling: telling.length });
        }
      }
      if (!found2.length) {
        report.unknown.push({ from: caller.id, call });
        continue;
      }
      if (found2.length > 1) {
        for (const f of found2) {
          const others = found2.filter((o) => o !== f).map((o) => g.byId.get(o.m.to).title);
          f.m.reasons.push(`${others.join(" and ")} also serve${others.length === 1 ? "s" : ""} it.`);
          f.m.rank -= others.length;
        }
      }
      let asked = false;
      for (const f of found2) {
        const link = dependsOn(g, caller.id, f.m.to);
        if (link?.status === "contradicted")
          report.rejected++;
        else if (link)
          report.linked.push({ ...f.m, status: link.status, evidence: link.evidence });
        else if (f.hosted || f.telling >= 2)
          report.candidates.push(f.m);
        else
          continue;
        asked = true;
      }
      if (!asked)
        report.tooCommon.push({ from: caller.id, call, matches: found2.length });
    }
  }
  report.candidates.sort((a, b) => b.rank - a.rank || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  if (limit)
    report.candidates = report.candidates.slice(0, limit);
  return report;
}
function callsBetween(caller, server) {
  const out = [];
  for (const call of callsOf(caller))
    for (const ep of endpointsOf(server))
      if (routeMatch(call.route, ep)) {
        out.push({ call, endpoint: ep });
        break;
      }
  return out;
}
var where = (c) => [c.at ? `at ${c.at}` : "", c.host ? `host ${c.host}` : ""].filter(Boolean).join(", ");
function callsText(g, r) {
  const t = (id) => g.byId.get(id).title;
  const repo = (id) => {
    const x = field(g.byId.get(id), "repo");
    return x ? ` (${x})` : "";
  };
  const total = r.candidates.length + r.linked.length + r.unknown.length + r.tooCommon.length;
  if (!total)
    return "No code on the map records the calls it makes. A survey adds them as `calls`, and the routes code serves as `endpoints`.";
  const out = [];
  if (r.candidates.length) {
    out.push(`Possible connections to ask about (${r.candidates.length}). Nothing here is decided: a person says whether each is right.`);
    for (const c of r.candidates) {
      const w = where(c.call);
      out.push(`  ${t(c.from)}${repo(c.from)} ${c.call.route.text}${w ? ` (${w})` : ""}`, `    -> ${t(c.to)}${repo(c.to)}`, `    ${c.reasons.join(" ")}`, "");
    }
  }
  if (r.unknown.length) {
    out.push(`Calls nothing on the map serves (${r.unknown.length}). Something these depend on isn't recorded:`);
    for (const u of r.unknown) {
      const w = where(u.call);
      out.push(`  ${t(u.from)}: ${u.call.route.text}${w ? ` (${w})` : ""}`);
    }
    out.push("");
  }
  if (r.tooCommon.length) {
    out.push(`Too common to match without a host (${r.tooCommon.length}): ${r.tooCommon.map((x) => `${t(x.from)} ${x.call.route.text}`).join(", ")}. Add the host or config key the call uses.`, "");
  }
  if (r.linked.length) {
    out.push(`Already on the map (${r.linked.length}):`);
    for (const l of r.linked)
      out.push(`  ${t(l.from)} ${l.call.route.text} -> ${t(l.to)}`);
    out.push("");
  }
  if (r.rejected)
    out.push(`${r.rejected} match${r.rejected === 1 ? "" : "es"} someone said was wrong, not asked again.`);
  return out.join("\n").trimEnd();
}
function proposedLink(g, c) {
  const w = where(c.call);
  return {
    to: c.to,
    type: "depends_on",
    status: "proposed",
    evidence: "inferred",
    note: `Calls ${c.call.route.text}${w ? ` (${w})` : ""}, which ${g.byId.get(c.to).title} serves as ${c.endpoint.text}.`
  };
}

// dist/src/sources.js
var DATED = /@(\d{4}-\d{2}-\d{2})$/;
var isSpoken = (s) => s.startsWith("interview:") || s.startsWith("session:") || s.startsWith("answer:");
var spokenOn = (n) => (n.review.sources ?? []).filter(isSpoken).map((s) => s.match(/\d{4}-\d{2}-\d{2}/)?.[0]).find((d) => !!d);
function docOrigin(n) {
  if (n.status !== "proposed" || n.review.evidence === "inferred")
    return null;
  const sources = n.review.sources ?? [];
  const refs = sources.filter((s) => s.startsWith("doc:"));
  if (!refs.length || sources.some(isSpoken))
    return null;
  const dates = refs.map((r) => r.match(DATED)?.[1]).filter((d) => !!d).sort();
  return { refs, date: dates.at(-1) };
}
function inferredNote(n) {
  if (n.review.evidence !== "inferred")
    return null;
  const sources = [...new Set(n.review.sources ?? [])];
  const docs = new Set(sources.filter((s) => s.startsWith("doc:")).map((s) => s.slice(4).replace(DATED, "").split("#")[0])).size;
  const code = sources.some((s) => s.startsWith("code:") || s.startsWith("survey:"));
  const parts = [docs === 1 ? "a document" : docs > 1 ? `${docs} documents` : "", code ? "code" : ""].filter(Boolean);
  return parts.length ? `read from ${parts.join(" and ")}` : "read from sources nobody has named";
}
function corroboration(n) {
  const sources = n.review.sources ?? [];
  const docs = new Set(sources.filter((s) => s.startsWith("doc:")).map((s) => s.slice(4).replace(DATED, "").split("#")[0])).size;
  return docs + (sources.some((s) => s.startsWith("code:") || s.startsWith("survey:")) ? 1 : 0);
}
var VERIFIED_AT = /^\d{4}-\d{2}-\d{2}(?:@[0-9a-f]{7,40})?$/i;
function checkedAt(n) {
  const m = n.review.verified_at?.match(/^(\d{4}-\d{2}-\d{2})(?:@([0-9a-f]{7,40})$)?/i);
  return m ? { day: m[1], ...m[2] ? { commit: m[2].toLowerCase() } : {} } : void 0;
}
var docNote = (o) => o.date ? `from a document last edited ${o.date}` : "from an undated document";
var WEB = /^https?:\/\//i;
function docView(raw) {
  let rest = raw.slice("doc:".length);
  const date = rest.match(DATED)?.[1];
  if (date)
    rest = rest.slice(0, -date.length - 1);
  const cut = rest.lastIndexOf("#");
  const where2 = cut >= 0 ? rest.slice(0, cut) : rest;
  const frag = cut >= 0 ? rest.slice(cut + 1) : "";
  const page = frag.match(/^page=(\d+)$/i)?.[1];
  const section = page ? `page ${page}` : frag || void 0;
  let label2 = where2;
  let href;
  if (WEB.test(where2)) {
    href = frag ? `${where2}#${frag}` : where2;
    try {
      const u = new URL(where2);
      const file = decodeURIComponent(u.pathname.split("/").filter(Boolean).at(-1) ?? "");
      label2 = file ? `${file} (${u.hostname})` : u.hostname;
    } catch {
      href = void 0;
    }
  }
  return { kind: "document", label: label2, section, date, href, raw };
}
function sourceView(raw) {
  const [kind, ...more] = raw.split(":");
  const rest = more.join(":");
  if (kind === "doc")
    return docView(raw);
  if (kind === "interview")
    return { kind: "interview", label: `Interview ${rest}`, raw };
  if (kind === "session") {
    const d = rest.match(/^(\d{4}-\d{2}-\d{2})-?(.*)$/);
    return { kind: "session", label: d?.[2] ? `Said while working: ${d[2].replace(/-/g, " ")}` : "Said while working", date: d?.[1], raw };
  }
  if (kind === "answer") {
    const [question, date] = rest.split("@");
    return { kind: "answer", label: `Decided: ${question.replace(/-/g, " ")}`, ...date ? { date } : {}, raw };
  }
  if (kind === "code") {
    const [path, symbol] = rest.split("#");
    return { kind: "code", label: path, section: symbol || void 0, raw };
  }
  if (kind === "survey")
    return { kind: "survey", label: `Code survey ${rest}`, raw };
  return { kind: "other", label: raw, raw };
}
var NEEDS_SOURCE = /* @__PURE__ */ new Set(["objective", "persona", "use_case", "app", "server", "database", "rule", "concept"]);

// dist/src/decisions.js
var unique = (xs) => [...new Set(xs)];
var docBacker = (ref) => {
  const { label: label2, section, date, href } = sourceView(ref);
  return { doc: { label: label2, ...section ? { section } : {}, ...date ? { date } : {}, ...href ? { href } : {} } };
};
function backersOf(n) {
  const doc = docOrigin(n);
  if (doc)
    return doc.refs.map(docBacker);
  if (n.review.evidence === "inferred" || !n.review.author)
    return [];
  const on = spokenOn(n);
  return [{ by: n.review.author, ...on ? { on } : {} }, ...(n.review.reviewed_by ?? []).filter((p) => p !== n.review.author).map((by) => ({ by }))];
}
var backerFrom = (s) => {
  if (s.startsWith("doc:"))
    return docBacker(s);
  const m = s.match(/^(.*?)(?:@(\d{4}-\d{2}-\d{2}))?$/);
  return { by: m[1], ...m[2] ? { on: m[2] } : {} };
};
var placeOf = (g, ref) => {
  const r = refOf(ref);
  return { ref, path: r ? `${r.repo}/${r.path}` : ref, node: nodeAt(g, ref) };
};
function namesOf2(g, places) {
  const nodes = unique(places.map((p) => p.node).filter((n) => !!n));
  const own = nodes.filter((n) => !isLibrary(n));
  return unique((own.length ? own : nodes).flatMap((n) => {
    const apps = isLibrary(n) ? appsBuilding(g, n.id) : appsOf(g, n.id);
    return apps.length ? apps.map((a) => a.title) : [n.title];
  }));
}
function decisionOf(g, gap) {
  const rule = gap.about.map((id) => g.byId.get(id)).find((n) => n?.type === "rule") ?? null;
  const picked = gap.status === "answered" && gap.answer?.option ? gap.answer.option - 1 : null;
  const sides = gap.options.map((option, i) => {
    const code = option.code.map((c) => placeOf(g, c));
    const current = !!rule && option.rule === void 0;
    return {
      option,
      current,
      backers: option.said_by.length ? option.said_by.map(backerFrom) : current ? backersOf(rule) : [],
      code,
      names: namesOf2(g, code),
      standing: picked === null ? "open" : i === picked ? "picked" : "lost"
    };
  });
  return { gap, rule, sides, picked };
}
var cache = /* @__PURE__ */ new WeakMap();
function decisions(g) {
  let had = cache.get(g);
  if (!had)
    cache.set(g, had = g.repo.gaps.filter((x) => x.options.length).map((x) => decisionOf(g, x)));
  return had;
}
var isOpen = (d) => d.picked === null && d.gap.status === "open";
function questioned(d) {
  const backed = d.sides.some((s) => s.backers.length);
  return d.sides.filter((s) => !backed || !s.backers.length).flatMap((s) => s.code);
}
function comesUp(g, d) {
  const apps = d.gap.about.filter((id) => g.byId.get(id)?.type === "app"), refs = questioned(d).map((p) => p.ref);
  const out = [];
  for (const u of g.ofType("use_case")) {
    if (u.status === "contradicted")
      continue;
    const inApps = appsOf(g, u.id).map((a) => a.id);
    const steps = stepsOf(u).filter((s) => {
      const app = s.app ?? (inApps.length === 1 ? inApps[0] : void 0);
      return (!apps.length || !app || apps.includes(app)) && s.code.some((c) => refs.some((r) => sameCode(c, r)));
    });
    for (const s of steps)
      out.push({ useCase: u.id, app: s.app ?? null, step: s.id });
    if (!steps.length && d.gap.about.includes(u.id))
      for (const app of apps.length ? apps.filter((a) => inApps.includes(a)) : [null])
        out.push({ useCase: u.id, app, step: null });
  }
  return out;
}
function wrongs(g) {
  const out = [];
  for (const d of decisions(g)) {
    if (d.picked === null)
      continue;
    const won = d.sides[d.picked];
    for (const s of d.sides.filter((x) => x.standing === "lost"))
      for (const p of s.code)
        if (p.node && !won.code.some((w) => sameCode(w.ref, p.ref)))
          out.push({ code: p.node, ref: p.ref, does: s.option.says, rule: d.rule, should: won.option.says, asked: d.gap.question, ...d.gap.answer?.by ? { by: d.gap.answer.by } : {}, ...d.gap.answer?.on ? { on: d.gap.answer.on } : {} });
  }
  for (const e of g.edges)
    if (e.status === "contradicted" && e.type === "enforces") {
      const code = g.byId.get(e.from), rule = g.byId.get(e.to);
      out.push({ code, does: e.note ?? "", rule, should: rule.title, ...e.stamp ? { by: e.stamp.by, on: e.stamp.on } : {} });
    }
  return out;
}
function doingAbout(g, rule) {
  const out = /* @__PURE__ */ new Map();
  for (const e of g.edgesOf(rule.id)) {
    if (e.type !== "enforces" || e.to !== rule.id)
      continue;
    const code = g.byId.get(e.from), repo = code.fields.repo;
    out.set(code.id, { code, path: e.at?.[0] && typeof repo === "string" ? `${repo}/${e.at[0].split("#")[0]}` : null, words: e.note ?? "", state: g.live(e) ? "same" : "wrong" });
  }
  for (const d of decisions(g).filter((x) => x.rule?.id === rule.id)) {
    const backed = d.sides.some((s) => s.backers.length);
    for (const [side, s] of d.sides.entries())
      for (const p of s.code) {
        if (!p.node)
          continue;
        const state = s.standing === "open" ? backed && s.backers.length ? "same" : "differs" : s.standing === "picked" ? "same" : "wrong";
        if (isLibraryBeside(p, s.code)) {
          if (state !== "same")
            out.delete(p.node.id);
          continue;
        }
        const had = out.get(p.node.id);
        out.set(p.node.id, { code: p.node, path: p.path, words: state === "same" && had?.words ? had.words : `${s.option.says}.${s.option.more ? ` ${s.option.more}` : ""}`.replace(/\.\.$/, "."), state, on: { decision: d.gap.id, side } });
      }
  }
  return [...out.values()].sort((a, b) => a.code.title.localeCompare(b.code.title));
}
var isLibraryBeside = (p, all) => isLibrary(p.node) && all.some((x) => x.node && !isLibrary(x.node));
var reasonsFor = (g, id) => g.repo.gaps.filter((x) => isWhy(x) && (x.answer?.says || x.guess) && x.about.includes(id)).map((gap) => ({ gap, says: gap.answer?.says ?? gap.guess, ...gap.notes ? { from: gap.notes } : {}, ...gap.status === "answered" && gap.answer ? { answer: gap.answer } : {} }));
function saidBy(n) {
  if (isRead(n.type))
    return "";
  const [first2, ...others] = backersOf(n);
  if (!first2)
    return "";
  const name2 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  if (first2.doc)
    return `${first2.doc.label}${first2.doc.section ? `, ${first2.doc.section}` : ""}${first2.doc.date ? `, last edited ${first2.doc.date}` : ", undated"}`;
  const agreed = others.map((x) => name2(x.by));
  return `${name2(first2.by)} said so${first2.on ? ` on ${first2.on}` : ""}${agreed.length ? `, and ${agreed.join(" and ")} agreed` : ""}`;
}

// dist/src/scope.js
function rulesOn(g, code, useCases) {
  const own = new Set(code), here = /* @__PURE__ */ new Set(), elsewhere = /* @__PURE__ */ new Map();
  for (const id of [...own])
    for (const x of g.reach(id, "down"))
      if (isLibrary(g.byId.get(x)))
        own.add(x);
  const followers = /* @__PURE__ */ new Map();
  const add = (rule, id) => followers.set(rule, (followers.get(rule) ?? /* @__PURE__ */ new Set()).add(id));
  for (const e of g.edges)
    if (e.type === "enforces" && g.live(e))
      add(e.to, e.from);
  for (const d of decisions(g))
    if (d.rule) {
      for (const s of d.sides)
        for (const p of s.code)
          if (p.node)
            add(d.rule.id, p.node.id);
    }
  for (const [rule, ids] of followers)
    if ([...ids].some((id) => own.has(id)))
      here.add(rule);
  for (const u of useCases) {
    const runs = g.reach(u, "down");
    for (const e of g.edgesOf(u)) {
      if (e.type !== "constrains" || e.to !== u || !g.live(e) || here.has(e.from))
        continue;
      const there = [...followers.get(e.from) ?? []].filter((id) => runs.has(id));
      if (there.length)
        elsewhere.set(e.from, /* @__PURE__ */ new Set([...elsewhere.get(e.from) ?? [], ...there]));
      else
        here.add(e.from);
    }
  }
  for (const id of here)
    elsewhere.delete(id);
  return { here, elsewhere };
}
var sortByTitle = (a, b) => a.title.localeCompare(b.title);
function scopeOf(g, ids) {
  const start = ids.map((id) => g.byId.get(id)).filter((n) => !!n);
  const up = /* @__PURE__ */ new Set();
  const down = /* @__PURE__ */ new Set();
  for (const n of start) {
    for (const id of g.reach(n.id, "up"))
      up.add(id);
    for (const id of g.reach(n.id, "down"))
      down.add(id);
  }
  const nodesIn = (set, type) => [...set].map((id) => g.byId.get(id)).filter((n) => n && n.type === type).sort(sortByTitle);
  const startIds = new Set(start.map((n) => n.id));
  const all = /* @__PURE__ */ new Set([...startIds, ...up, ...down]);
  const useCases = [.../* @__PURE__ */ new Set([...start.filter((n) => n.type === "use_case"), ...nodesIn(up, "use_case")])];
  const rules = /* @__PURE__ */ new Map();
  const addRule = (id) => {
    const r = g.byId.get(id);
    if (r?.type === "rule")
      rules.set(id, r);
  };
  for (const n of start)
    if (n.type === "rule")
      addRule(n.id);
  for (const e of g.edges) {
    if (!g.live(e))
      continue;
    if (e.type === "enforces" && startIds.has(e.from))
      addRule(e.to);
    if (e.type === "constrains" && useCases.some((u) => u.id === e.to))
      addRule(e.from);
    if (e.type === "about" && startIds.has(e.to))
      addRule(e.from);
  }
  const concepts = /* @__PURE__ */ new Map();
  for (const e of g.edges) {
    if (!g.live(e))
      continue;
    if (e.type === "about" && rules.has(e.from))
      concepts.set(e.to, g.byId.get(e.to));
    if (e.type === "implements" && startIds.has(e.from))
      concepts.set(e.to, g.byId.get(e.to));
  }
  for (const n of start)
    if (n.type === "concept")
      concepts.set(n.id, n);
  for (const r of rules.keys())
    all.add(r);
  const live5 = g.edges.filter((e) => g.live(e));
  const dUse = new Set(start.filter((n) => n.type === "use_case").map((n) => n.id));
  for (const e of live5)
    if (startIds.has(e.from) && g.byId.get(e.to)?.type === "use_case" && (e.type === "realizes" || e.type === "constrains"))
      dUse.add(e.to);
  for (const id of [...dUse])
    for (const x of g.reach(id, "up"))
      if (g.byId.get(x)?.type === "use_case")
        dUse.add(x);
  const dRules = new Set(start.filter((n) => n.type === "rule").map((n) => n.id));
  const code = start.filter((n) => n.type === "implementation").map((n) => n.id);
  const asked = [...dUse].filter((id) => !code.length || startIds.has(id));
  for (const e of live5) {
    if (e.type === "constrains" && asked.includes(e.to))
      dRules.add(e.from);
    if (e.type === "about" && startIds.has(e.to))
      dRules.add(e.from);
  }
  const on = rulesOn(g, code, code.length ? dUse : []);
  for (const id of on.here)
    dRules.add(id);
  const dConcepts = new Set(start.filter((n) => n.type === "concept").map((n) => n.id));
  for (const e of live5) {
    if (e.type === "about" && dRules.has(e.from))
      dConcepts.add(e.to);
    if (e.type === "implements" && startIds.has(e.from))
      dConcepts.add(e.to);
  }
  const dUp = /* @__PURE__ */ new Set();
  for (const id of dUse)
    for (const x of g.reach(id, "up"))
      dUp.add(x);
  const pick2 = (ids2) => [...ids2].map((id) => g.byId.get(id)).filter(Boolean).sort(sortByTitle);
  return {
    start,
    up,
    down,
    rules: [...rules.values()].sort(sortByTitle),
    concepts: [...concepts.values()].sort(sortByTitle),
    useCases: useCases.sort(sortByTitle),
    personas: nodesIn(up, "persona"),
    objectives: nodesIn(up, "objective"),
    contradictions: g.edges.filter((e) => e.status === "contradicted" && (all.has(e.from) || all.has(e.to))),
    falseNodes: [
      ...new Set(g.edges.filter((e) => e.status !== "contradicted" && (all.has(e.from) || all.has(e.to))).flatMap((e) => [e.from, e.to]).filter((id) => g.byId.get(id)?.status === "contradicted" && !startIds.has(id)))
    ].map((id) => g.byId.get(id)).sort(sortByTitle),
    direct: {
      useCases: pick2(dUse),
      rules: pick2(dRules).filter((n) => n.type === "rule"),
      concepts: pick2(dConcepts).filter((n) => n.type === "concept"),
      personas: nodesIn(dUp, "persona"),
      objectives: nodesIn(dUp, "objective")
    },
    elsewhere: [...on.elsewhere].filter(([id]) => !dRules.has(id)).map(([id, by]) => ({ rule: g.byId.get(id), by: pick2(by) })).sort((a, b) => sortByTitle(a.rule, b.rule))
  };
}
var gist = (n) => field(n, "statement") ?? field(n, "definition") ?? field(n, "goal") ?? field(n, "summary") ?? field(n, "measure") ?? "";

// dist/src/search.js
var FILLER2 = new Set("a about an and any are as at be been but by can could did do does during for from get gets had happen happens has have how i if in into is it its me my no not of on or our should so than that the their them then there these they this those to us was we were what when where which who whom whose why will with would you your".split(" "));
var wordsIn = (text5) => text5.toLowerCase().normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function stem(w) {
  const verb = w.replace(/([^aeiou])(ing|ed)$/, "$1"), noun = w.replace(/(ies|es|e|y)$/, "");
  const s = verb !== w && verb.length > 2 && /[aeiouy]/.test(verb) ? verb : noun.length > 3 ? noun : w;
  return s.length > 3 ? s.replace(/([^s])s$/, "$1") : s;
}
var meets = (word, s) => word.startsWith(s) || word.length > 3 && s.startsWith(word) && s.length - word.length < 3 ? 1 : s.length > 3 && word.includes(s) ? 0.5 : 0;
function rank(entries2, query, limit = 10) {
  const typed = [...new Set(wordsIn(query))];
  const said = typed.filter((w) => !FILLER2.has(w));
  const words2 = said.length ? said : typed;
  const stems = words2.map(stem);
  const best = (text5, s) => Math.max(0, ...text5.map((w) => meets(w, s)));
  const rows = entries2.map((e) => {
    const names2 = [e.title, ...e.names].map(wordsIn), body = wordsIn(e.body);
    return { e, got: stems.map((s) => Math.max(...names2.map((n) => best(n, s) * (meets(n[0] ?? "", s) === 1 ? 6 : 4)), best(body, s))) };
  });
  const weight = stems.map((_, i) => Math.log(1 + rows.length / (1 + rows.filter((r) => r.got[i] > 0).length)));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const hits = rows.map(({ e, got }) => {
    const share = sum(weight.filter((_, i) => got[i] > 0)) / sum(weight);
    return { id: e.id, title: e.title, share, score: Math.round(sum(got.map((x, i) => x * weight[i])) * share * 100) / 100, missing: words2.filter((_, i) => !got[i]) };
  }).filter((h) => h.share > 0);
  const top = Math.max(0, ...hits.map((h) => h.share));
  const enough = hits.some((h) => !h.missing.length) ? 2 / 3 : top / 2;
  return hits.filter((h) => h.share >= enough).sort((a, b) => Number(a.missing.length > 0) - Number(b.missing.length > 0) || b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit).map(({ id, score, missing }) => ({ id, score, missing }));
}
var entryOf = (n) => ({
  id: n.id,
  title: n.title,
  names: fieldList(n, "also_called"),
  body: [n.id, gist(n), field(n, "summary"), field(n, "rationale"), field(n, "applies_when"), ...fieldList(n, "caveats"), ...stepsOf(n).flatMap((s) => [s.title, s.person, s.system, ...s.at])].filter(Boolean).join(" ")
});
var search = (g, query, limit = 10) => rank(g.nodes.map(entryOf), query, limit).map(({ id, score, missing }) => ({ node: g.byId.get(id), score, missing }));
function searchText(g, query) {
  const hits = search(g, query);
  if (!hits.length)
    return `Nothing matches "${query}".`;
  const rows = hits.map(({ node: n, missing }) => [n.id, `  ${n.title} (${g.label(n.type)}, ${TRUST_WORDS[g.trust(n.id)]})`, `  ${gist(n)}`, ...missing.length ? [`  Doesn't mention: ${missing.join(", ")}`] : []].join("\n"));
  return [...hits[0].missing.length ? [`Nothing has every word of "${query}". The closest, and what each one doesn't mention:`, ""] : [], ...rows].join("\n");
}

// dist/src/names.js
var plain2 = (s) => s.trim().toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, " ");
function named(g, text5) {
  const exact = g.byId.get(text5.trim());
  if (exact)
    return [exact];
  const want = plain2(text5);
  return want ? g.nodes.filter((n) => [n.title, ...fieldList(n, "also_called")].some((s) => plain2(s) === want)) : [];
}
var saidIn = (n) => [n.title, ...["summary", "goal", "measure", "statement", "rationale", "applies_when", "definition"].map((k) => field(n, k)), ...fieldList(n, "caveats"), ...stepsOf(n).flatMap((s) => [s.title, s.person, s.system])].filter(Boolean).join("\n");
var spelled = (c) => {
  const names2 = [c.title, ...fieldList(c, "also_called")].map((s) => s.trim()).filter(Boolean);
  if (!names2.length)
    return null;
  const any = names2.map((s) => s.split(/[\s-]+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s-]+")).join("|");
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?:e?s)?(?![\\p{L}\\p{N}])`, "iu");
};
function conceptsNamed(g, nodes) {
  const texts = nodes.map((n) => ({ id: n.id, text: saidIn(n) }));
  return g.ofType("concept").filter((c) => {
    if (c.status === "contradicted")
      return false;
    const re = spelled(c);
    return !!re && texts.some((x) => x.id !== c.id && re.test(x.text));
  });
}

// dist/src/sequence.js
var links = (g, id, back) => g.edgesOf(id).filter((e) => e.type === "comes_after" && (back ? e.from : e.to) === id && g.live(e));
function hops(g, id, back) {
  const out = [];
  const seen = /* @__PURE__ */ new Set([id]);
  const queue = [id];
  for (let at = queue.shift(); at !== void 0; at = queue.shift())
    for (const link of links(g, at, back)) {
      const next = back ? link.to : link.from;
      if (seen.has(next))
        continue;
      seen.add(next);
      queue.push(next);
      out.push({ node: g.byId.get(next), beside: g.byId.get(at), link });
    }
  return out;
}
var laterThan = (g, id) => hops(g, id, false);
var besides = (g, id) => ({
  before: links(g, id, true).map((e) => g.byId.get(e.to)),
  next: links(g, id, false).map((e) => g.byId.get(e.from))
});
function earlierThan(g, id) {
  const by = new Map(hops(g, id, true).map((h) => [h.node.id, h]));
  const out = [];
  const seen = /* @__PURE__ */ new Set([id]);
  const visit = (at) => {
    for (const { to } of links(g, at, true)) {
      if (seen.has(to))
        continue;
      seen.add(to);
      visit(to);
      out.push(by.get(to));
    }
  };
  visit(id);
  return out;
}
function loops(g) {
  const out = [];
  const done = /* @__PURE__ */ new Set();
  const visit = (id, path) => {
    const at = path.indexOf(id);
    if (at >= 0)
      out.push(path.slice(at).map((x) => g.byId.get(x)));
    if (at >= 0 || done.has(id))
      return;
    for (const { to } of links(g, id, true))
      visit(to, [...path, id]);
    done.add(id);
  };
  for (const u of g.ofType("use_case"))
    visit(u.id, []);
  return out;
}

// dist/src/category.js
var sorts = {
  server: "technical",
  database: "technical",
  integration: "technical",
  // "Who reads this report?" and "which repo is this in?" are both about code, so code and apps settle nothing.
  implementation: void 0,
  app: void 0
};
function nodeCategory(g, id) {
  const type = g.byId.get(id)?.type ?? "";
  return type !== "app" && g.nodeTypes.get(type)?.layer === "implementation" ? "technical" : "business";
}
function gapCategory(g, gap) {
  if (gap.category)
    return gap.category;
  const sides = gap.about.map((id) => {
    const type = g.byId.get(id)?.type ?? "";
    return g.nodeTypes.get(type)?.layer === "implementation" ? sorts[type] : g.byId.has(id) ? "business" : void 0;
  });
  if (sides.includes("business"))
    return "business";
  return sides.length && sides.every((s) => s === "technical") ? "technical" : void 0;
}
var QUESTION_KINDS = {
  "To decide": { ask: "Settle which is right", means: "The code goes against what somebody said, or two places do the same thing differently. Somebody picks." },
  Why: { ask: "Check the guesses at why", means: "Nobody has said why the business wants these. Orbit guessed from the code: is that it?" },
  "Doesn't match": { ask: "Settle what someone found doesn't match the map", means: "Someone found, during real work, that the map says something else. A person decides which is right." },
  "Open question": { ask: "Questions already asked and not answered", means: "Questions someone has asked and nobody has answered." },
  "Needs re-check": { ask: "Re-check what may have changed", means: "Somebody said it, and something has changed since." },
  "Unenforced rule": { ask: "Ask who follows the rules no code follows", means: "Rules nothing in the code follows. Are they followed by hand, or not at all?" },
  "Dark code": { ask: "Explain code nobody has tied to a person", means: "Code with no path to anyone it serves." },
  "Nobody uses": { ask: "Ask who uses it", means: "Apps on the map with no use case: nobody has said who uses them, or for what." },
  "Nothing implements": { ask: "Find the code behind these", means: "Use cases nobody has found the code for." },
  "Nothing built": { ask: "Find the code for these apps", means: "Apps nobody has found the code for." },
  "Unknown dependency": { ask: "Find what serves these requests", means: "Requests nothing on the map serves." },
  "Possible connection": { ask: "Settle which code calls which", means: "Requests that look like they reach other code on the map. Do they?" },
  "Nothing writes it": { ask: "Find what writes this data", means: "Data something reads and nothing on the map writes: code nobody has mapped, a component, or a person." },
  "Where it runs": { ask: "Ask where it runs", means: "Apps and databases with no server recorded." },
  "Nothing runs here": { ask: "Ask what runs here", means: "Servers with nothing recorded on them." },
  "Nothing uses it": { ask: "Ask what uses it", means: "Databases no app or code is recorded using." },
  "No objective": { ask: "Ask why", means: "Use cases with no recorded reason the business wants them.", inTalk: true },
  "No rules": { ask: "Draw out the rules", means: "Use cases with no recorded rules. Are there really none?", inTalk: true },
  "Nothing advances": { ask: "Connect objectives to work", means: "Objectives no use case is tied to.", inTalk: true },
  "From a document": { ask: "Double-check what came from documents, oldest first", means: "Recorded from a document, oldest first. Documents go out of date.", inTalk: true },
  Inferred: { ask: "Go over what was worked out from code and documents, best supported first", means: "Worked out from code or documents. Is each one right, and why?", inTalk: true },
  Unreviewed: { ask: "Confirm or correct", means: "Rules, objectives and apps one person has said. Does somebody else agree?", inTalk: true },
  "Single source": { ask: "Find a second source", means: "Confirmed on one person's word.", inTalk: true }
};
var KIND_ORDER = Object.keys(QUESTION_KINDS);
var isWaiting = (kind) => !("inTalk" in QUESTION_KINDS[kind]);

// dist/src/coverage.js
var ratio = (hit, total) => ({ total, hit, percent: total ? Math.round(hit / total * 100) : 100 });
function coverage(g) {
  const code = g.ofType("implementation");
  const traced = code.filter((n) => g.reachesType(n.id, "persona"));
  const toObjective = code.filter((n) => g.reachesType(n.id, "objective"));
  const rules = g.ofType("rule").filter((r) => r.status !== "contradicted");
  const right = new Set(decisions(g).flatMap((d) => {
    if (!d.rule)
      return [];
    const says = d.picked !== null ? [d.sides[d.picked]] : d.sides.some((s) => s.current) ? d.sides.filter((s) => s.current) : d.sides;
    return says.some((s) => s.code.length) ? [d.rule.id] : [];
  }));
  const enforced = rules.filter((r) => right.has(r.id) || g.edgesOf(r.id).some((e) => e.type === "enforces" && e.to === r.id && g.follows(e, r.id)));
  const useCases = g.ofType("use_case").filter((u) => u.status !== "contradicted");
  const withWhy = useCases.filter((u) => g.reachesType(u.id, "objective") || reasonsFor(g, u.id).some((r) => r.answer));
  const realized = (id) => {
    for (const d of [id, ...g.reach(id, "down")]) {
      if (g.edgesOf(d).some((e) => e.type === "realizes" && e.to === d && g.follows(e, d)))
        return true;
      const n = g.byId.get(d);
      if (n?.type === "use_case" && stepsOf(n).some((s) => s.code.length))
        return true;
    }
    return false;
  };
  const objectives = g.ofType("objective");
  const said = g.nodes.filter((n) => !isRead(n.type));
  const all = decisions(g);
  return {
    read: ratio(useCases.filter((u) => stepsOf(u).some((s) => s.read) || u.reading?.nothing_in.length).length, useCases.length),
    codeToPersona: ratio(traced.length, code.length),
    codeToObjective: ratio(toObjective.length, code.length),
    rulesEnforced: ratio(enforced.length, rules.length),
    useCasesWithWhy: ratio(withWhy.length, useCases.length),
    decided: ratio(all.filter((d) => d.picked !== null).length, all.length),
    reviewed: ratio(said.filter((n) => ["reviewed", "single-source"].includes(g.trust(n.id))).length, said.length),
    darkCode: code.filter((n) => !traced.includes(n)).map((n) => n.id),
    orphanedUseCases: useCases.filter((u) => !realized(u.id)).map((u) => u.id),
    orphanedObjectives: objectives.filter((o) => !g.neighbors(o.id, "down").length).map((o) => o.id),
    unenforcedRules: rules.filter((r) => !enforced.includes(r)).map((r) => r.id),
    wrong: wrongs(g).filter((w) => w.ref),
    contradictions: g.edges.filter((e) => e.status === "contradicted").map((e) => ({ from: e.from, to: e.to, type: e.type, note: e.note ?? "" }))
  };
}

// dist/src/data.js
var DATA_LINKS = /* @__PURE__ */ new Set(["reads", "writes"]);
var byTitle4 = (a, b) => a.title.localeCompare(b.title);
var unique2 = (xs) => [...new Map(xs.map((x) => [x.id, x])).values()].sort(byTitle4);
function librariesIn(g, id) {
  const seen = /* @__PURE__ */ new Set([id]);
  const queue = [id];
  for (let at = queue.shift(); at !== void 0; at = queue.shift()) {
    for (const e of g.edgesOf(at)) {
      if (e.type !== "depends_on" || e.from !== at || seen.has(e.to) || !g.live(e) || !isLibrary(g.byId.get(e.to)))
        continue;
      seen.add(e.to);
      queue.push(e.to);
    }
  }
  seen.delete(id);
  return [...seen];
}
function databasesReached(g, n) {
  const through = n.type === "app" ? librariesOf(g, n.id).map((l) => l.id) : librariesIn(g, n.id);
  return unique2([n.id, ...through].flatMap((id) => databasesOf(g, id)));
}
function touchesOf(g, conceptId) {
  const links2 = /* @__PURE__ */ new Map();
  for (const e of g.edgesOf(conceptId)) {
    if (!DATA_LINKS.has(e.type) || e.to !== conceptId || !g.live(e))
      continue;
    if (!links2.has(e.from) || e.type === "writes")
      links2.set(e.from, e);
  }
  return [...links2.values()].map((link) => {
    const node = g.byId.get(link.from);
    const apps = node.type === "app" ? [node] : isLibrary(node) ? appsBuilding(g, node.id) : appsOf(g, node.id);
    return { node, link, writes: link.type === "writes", apps: unique2(apps), databases: databasesReached(g, node) };
  }).sort((a, b) => byTitle4(a.node, b.node));
}
function storesOf(g, conceptId) {
  const touches = touchesOf(g, conceptId);
  const databases = unique2(touches.flatMap((t) => t.databases));
  if (touches.some((t) => !t.databases.length))
    databases.push(null);
  return databases.map((database) => {
    const here = touches.filter((t) => database ? t.databases.some((d) => d.id === database.id) : !t.databases.length);
    const writers = here.filter((t) => t.writes);
    return { database, writers, readers: here.filter((t) => !t.writes), apps: unique2(here.flatMap((t) => t.apps)), writingApps: unique2(writers.flatMap((t) => t.apps)) };
  });
}
var most = (d, of) => Math.max(0, ...d.stores.map(of));
function sharedData(g) {
  return g.ofType("concept").filter((c) => c.status !== "contradicted").map((concept) => {
    const stores = storesOf(g, concept.id);
    return { concept, stores, apps: unique2(stores.flatMap((s) => s.apps)) };
  }).filter((d) => d.stores.length).sort((a, b) => most(b, (s) => s.writingApps.length) - most(a, (s) => s.writingApps.length) || most(b, (s) => s.apps.length) - most(a, (s) => s.apps.length) || byTitle4(a.concept, b.concept));
}
function unwritten(g, conceptId) {
  const stores = storesOf(g, conceptId);
  if (stores.some((s) => !s.database && s.writers.length))
    return [];
  const anyWriter = stores.some((s) => s.writers.length);
  return stores.filter((s) => s.readers.length && !s.writers.length && (s.database || !anyWriter));
}
function dataReach(g, ids) {
  const out = [];
  for (const concept of g.ofType("concept").sort(byTitle4)) {
    const touches = touchesOf(g, concept.id);
    const mine = touches.filter((t) => t.writes && ids.has(t.node.id));
    if (!mine.length)
      continue;
    const others = touches.filter((t) => !ids.has(t.node.id)).flatMap((t) => {
      const same2 = mine.some((m) => m.databases.some((d) => t.databases.some((x) => x.id === d.id)));
      const unsure = !same2 && mine.some((m) => !m.databases.length || !t.databases.length);
      return same2 || unsure ? [{ ...t, unsure }] : [];
    });
    if (others.length)
      out.push({ concept, by: mine.map((m) => m.node), others });
  }
  return out;
}
var names = (xs) => xs.map((x) => x.title).join(", ");
var touchName = (t) => t.node.type === "app" || !t.apps.length || names(t.apps) === t.node.title ? t.node.title : `${t.node.title} (${names(t.apps)})`;
var dataReachLine = (d, t) => `${touchName(t)} ${t.writes ? "also writes" : "reads"} ${d.concept.title}.${t.unsure ? " Whether it is the same database isn't recorded." : ""}`;
function dataText(g, conceptId) {
  const all = sharedData(g).filter((d) => !conceptId || d.concept.id === conceptId);
  if (!all.length) {
    const c = conceptId ? g.byId.get(conceptId) : void 0;
    if (conceptId && !c)
      return `No node "${conceptId}".`;
    if (c && c.type !== "concept")
      return `${c.title} is not a concept. Data is recorded on the concept it is about, like "Standing order".`;
    return `Nothing is recorded reading or writing ${c ? c.title : "any data"} yet. Link the code to the concept the data is about with \`reads\` or \`writes\`.`;
  }
  const out = [];
  for (const { concept, stores } of all) {
    out.push(`${concept.title}  ${concept.id}  [${TRUST_WORDS[g.trust(concept.id)]}]`);
    if (field(concept, "definition"))
      out.push(`  ${field(concept, "definition")}`);
    const kept2 = stores.filter((s) => s.database);
    const written = kept2.filter((s) => s.writers.length);
    if (written.length > 1)
      out.push(`  Written in ${written.length} databases: ${written.map((s) => s.database.title).join(", ")}. These may be separate copies.`);
    const missing = new Set(unwritten(g, concept.id).map((s) => s.database?.id));
    for (const s of stores) {
      const shared2 = s.writingApps.length > 1 ? `: ${s.writingApps.length} apps write it` : s.apps.length > 1 ? `: ${s.apps.length} apps share it` : "";
      out.push(`  ${s.database?.title ?? "Database not recorded"}${s.database ? shared2 : ""}`);
      if (s.writers.length)
        out.push(`    Written by: ${s.writers.map(touchName).join(", ")}`);
      else if (missing.has(s.database?.id))
        out.push("    Nothing on the map writes it here.");
      if (s.readers.length)
        out.push(`    Read by: ${s.readers.map(touchName).join(", ")}`);
    }
    out.push("");
  }
  return out.join("\n").trimEnd();
}

// dist/src/commands.js
var trustWord = (g, id) => TRUST_WORDS[g.trust(id)];
var name = (g, id) => g.byId.get(id)?.title ?? id;
var line = (g, n) => `${n.title} (${g.label(n.type)}${g.trust(n.id) === "read" ? "" : `, ${trustWord(g, n.id)}`})`;
var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function falseSentence(g, e) {
  return `${name(g, e.from)} does not ${g.linkTypes.get(e.type)?.verb ?? e.type.replace(/_/g, " ")} ${name(g, e.to)}`;
}
var listed = (xs) => xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
var low = (s) => new RegExp("^\\p{Lu}\\p{Ll}", "u").test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
var stop = (s) => /[.!?]$/.test(s) ? s : `${s}.`;
var person = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function sideNote(s) {
  const said = s.backers.map((b) => b.doc ? `${b.doc.label}${b.doc.section ? `, ${b.doc.section}` : ""}${b.doc.date ? `, last edited ${b.doc.date}` : ""}` : `${person(b.by)} said so${b.on ? ` on ${b.on}` : ""}`);
  return [...said, s.names.length ? `the ${listed(s.names)} ${s.names.length === 1 ? "does" : "do"} this` : ""].filter(Boolean).join("; ");
}
var sidesText = (d) => `${d.sides.map((s, i) => `${i ? low(s.option.says) : s.option.says}${sideNote(s) ? ` (${sideNote(s)})` : ""}`).join(", or ")}?`;
function wrongSentence(g, w) {
  if (!w.ref)
    return stop(`${w.code.title} does not ${g.linkTypes.get("enforces")?.verb ?? "enforce"} ${w.should}. ${w.does}`.replace(/\.\s*$/, ""));
  const who = w.by ? ` (${person(w.by)} decided${w.on ? `, ${w.on}` : ""})` : "";
  return `${w.asked} "${w.should}"${who}. ${w.code.title} (\`${w.ref.slice(5)}\`) does something else: "${w.does}".`;
}
function reportSentence(g, r) {
  const what = r.about.map((id) => `${name(g, id)} (${g.byId.has(id) ? trustWord(g, id) : id})`).join(", ");
  const by = r.raised_by ? ` Reported by ${r.raised_by}.` : "";
  const seen = r.sources.length ? ` Seen in ${r.sources.join(", ")}.` : "";
  return `${what}: ${r.found ?? ""} ${r.question}${seen}${by}${r.route_to ? ` Ask ${r.route_to}.` : ""}`.replace(/\s+/g, " ").trim();
}
function coverageText(g) {
  const c = coverage(g);
  const row = (label2, r) => r.total ? [`${`  ${label2}`.padEnd(36)} ${`${r.percent}%`.padStart(4)}  (${r.hit} of ${r.total})`] : [];
  const part = (head, rows) => rows.length ? ["", head, ...rows] : [];
  const out = [
    `${g.repo.config.name}`,
    ...part("What the code does", [...row("Use cases read from the code", c.read), ...row("Code somebody's work leads to", c.codeToPersona), ...row("Code that leads to an objective", c.codeToObjective)]),
    ...part("What it should do, and why", [...row("Rules the code follows", c.rulesEnforced), ...row("Use cases with a why", c.useCasesWithWhy), ...row("Decided, of what there was to", c.decided), ...row("Reviewed or single source", c.reviewed)])
  ];
  const list4 = (title, ids) => {
    if (!ids.length)
      return;
    out.push("", `${title} (${ids.length})`, ...ids.map((id) => `  ${id}  ${name(g, id)}`));
  };
  if (c.wrong.length || c.contradictions.length) {
    out.push("", `Known false (${c.wrong.length + c.contradictions.length})`);
    for (const w of c.wrong)
      out.push(`  ${wrongSentence(g, w).replace(/`/g, "")}`);
    for (const x of c.contradictions)
      out.push(`  ${falseSentence(g, x)}`, `    ${x.note}`);
  }
  list4("Dark code: nobody's work leads to it", c.darkCode);
  list4("Use cases nobody has found the code for", c.orphanedUseCases);
  list4("Objectives nothing advances", c.orphanedObjectives);
  list4("Rules nothing in the code follows", c.unenforcedRules);
  return out.join("\n");
}
function traceText(g, id, down = false) {
  const n = g.byId.get(id);
  if (!n)
    return `No node "${id}".`;
  const out = [`${line(g, n)}`, `${id}`, ""];
  if (!down) {
    const paths = g.pathsUp(id);
    if (!paths.length)
      out.push("Nothing above this: no path to a persona or objective.");
    for (const p of paths)
      out.push(p.map((x) => name(g, x)).join("  \u2192  "));
    if (paths.length === 50)
      out.push("", "Showing the 50 shortest paths.");
  } else {
    const layers = g.layers(id, "down");
    if (!layers.size)
      out.push("Nothing below this.");
    const byD = /* @__PURE__ */ new Map();
    for (const [x, inf] of layers)
      byD.set(inf.d, [...byD.get(inf.d) ?? [], x]);
    for (const d of [...byD.keys()].sort()) {
      out.push(`${"  ".repeat(d - 1)}${d}: ${byD.get(d).map((x) => `${name(g, x)} [${g.label(g.byId.get(x).type)}]`).join(", ")}`);
    }
  }
  const falseHere = g.edgesOf(id).filter((e) => e.status === "contradicted");
  if (falseHere.length) {
    out.push("", "Known false:");
    for (const e of falseHere)
      out.push(`  ${falseSentence(g, e)}. ${e.note ?? ""}`);
  }
  return out.join("\n");
}
function decisionLines(d) {
  return [
    `- ${d.gap.question}${d.gap.notes ? ` ${stop(d.gap.notes)}` : ""} (\`${d.gap.id}\`${d.gap.route_to ? `, ask ${d.gap.route_to}` : ""})`,
    ...d.sides.map((s, i) => `  - ${i + 1}. ${s.option.says}${s.option.more ? `. ${s.option.more.replace(/\.$/, "")}` : ""}${sideNote(s) ? ` (${sideNote(s)}${s.code.length ? `: ${s.code.map((c) => `\`${c.ref.slice(5)}\``).join(", ")}` : ""})` : ""}`)
  ];
}
function reasonLine(g, u) {
  const [r] = reasonsFor(g, u.id);
  if (!r)
    return "";
  const who = r.answer?.by ? person(r.answer.by) : "";
  return `${stop(r.says)} (${!r.answer ? "a guess from the code; nobody has said" : r.answer.agreed ? `a guess ${who} agreed with on ${r.answer.on}` : `${who} said so on ${r.answer.on}`})`;
}
function contextMarkdown(g, ids, openGaps = g.repo.gaps.filter((x) => x.status === "open")) {
  const apps = ids.map((id) => g.byId.get(id)).filter((n) => n?.type === "app");
  const expanded = ids.flatMap((id) => {
    if (g.byId.get(id)?.type !== "app")
      return [id];
    const m = membersOf(g, id);
    return [...m.useCases, ...m.code].map((n) => n.id);
  });
  const s = scopeOf(g, expanded);
  if (!s.start.length && !apps.length)
    return `No knowledge recorded for: ${ids.join(", ")}`;
  const out = [];
  const from2 = (n) => {
    const o = docOrigin(n);
    const i = inferredNote(n);
    return o ? ` (${docNote(o)})` : i ? ` (${i})` : saidBy(n) ? ` (${saidBy(n)})` : "";
  };
  const read2 = (n) => checkedAt(n) ? ` on ${checkedAt(n).day}` : "";
  const t = (n) => g.trust(n.id) === "read" ? `**${trustWord(g, n.id)}**${read2(n)}` : `**${trustWord(g, n.id)}**${from2(n)}`;
  const origin = (n) => {
    const o = docOrigin(n);
    const i = inferredNote(n);
    return o ? `, ${docNote(o)}` : i ? `, ${i}` : "";
  };
  out.push(`# Orbit context: ${ids.map((id) => g.byId.get(id)).filter((n) => !!n).map((n) => n.title).join(", ")}`, "");
  out.push("What the code does is read from the code: true on the day it was read, and no sign that it is right. What it should do, and why, comes from people, with a word for how far to believe it: Reviewed (somebody other than its author agreed), Single source (one person vouches), Unreviewed (one person or a document says so), Needs re-check (may no longer be true), Inferred (worked out from code or documents; no person has said it), Known false. Treat Inferred as a guess and never repeat it to someone as how the business works. The older a document, the less likely it still holds. Whatever nobody has said anything about stays the way the code does it.", "");
  for (const a of apps) {
    const m = membersOf(g, a.id);
    const also = fieldList(a, "also_called");
    out.push(`## ${a.title}`, `${g.label(a.type)} \xB7 ${t(a)} \xB7 \`${a.id}\`${also.length ? ` \xB7 also called ${also.join(", ")}` : ""}`, "");
    if (gist(a))
      out.push(gist(a), "");
    if (m.useCases.length)
      out.push(`Used for: ${m.useCases.map((u) => `${u.title} (\`${u.id}\`)`).join(", ")}`, "");
    if (m.code.length)
      out.push(`Built from: ${m.code.map((c) => `${c.title} (\`${c.id}\`)`).join(", ")}`, "");
    if (!m.useCases.length && !m.code.length)
      out.push("Nothing is recorded as happening in it or belonging to it yet.", "");
  }
  for (const n of s.start.filter((x) => ids.includes(x.id))) {
    out.push(`## ${n.title}`, `${g.label(n.type)} \xB7 ${t(n)} \xB7 \`${n.id}\``, "");
    if (gist(n))
      out.push(gist(n), "");
    if (n.status === "contradicted")
      out.push(`Known false: ${field(n, "notes") ?? field(n, "note") ?? "recorded as wrong."} Do not build on it.`, "");
    const why = field(n, "rationale") ?? (n.type === "use_case" ? reasonLine(g, n) : void 0);
    if (why)
      out.push(`Why: ${why}`, "");
    const journeys = n.type === "use_case" ? journeysOf(g, n) : [];
    for (const j of journeys)
      out.push(`### How it is done${j.app ? ` in ${j.app.title}` : ""} (${journeyFrom(j)})`, "", ...journeyLines(j, g), "");
    for (const id of n.reading?.nothing_in ?? [])
      out.push(`${name(g, id)}: its code was read on ${n.reading.on}, and nothing in it does this.`, "");
    const paths = fieldList(n, "paths");
    if (paths.length)
      out.push(`Lives in: ${paths.map((p) => `\`${field(n, "repo") ? field(n, "repo") + "/" : ""}${p}\``).join(", ")}`, "");
  }
  const code = s.start.some((n) => n.type === "implementation");
  const doing = [...new Map([...s.start.filter((n) => n.type === "use_case"), ...code ? s.direct.useCases : []].map((n) => [n.id, n])).values()];
  const elsewhere = (hops2) => [...new Map(hops2.filter((h) => !doing.some((n) => n.id === h.node.id)).map((h) => [h.node.id, h])).values()];
  const hop = (h) => {
    const where2 = appsOf(g, h.node.id).map((a) => a.title).join(", ");
    return `${h.node.title}${where2 ? `, in ${where2}` : ""} (\`${h.node.id}\`)${h.link.note ? `. ${h.link.note.replace(/\.$/, "")}` : ""}.`;
  };
  const first2 = elsewhere(doing.flatMap((n) => earlierThan(g, n.id)));
  const later = elsewhere(doing.flatMap((n) => laterThan(g, n.id)));
  if (first2.length)
    out.push("## What comes before", "", "Each leaves something a later one starts from. To try this out from the start, go through them in this order.", "", ...first2.map((h, i) => `${i + 1}. ${hop(h)}`), "");
  if (later.length)
    out.push("## What comes after", "", "These start from what is left here, so a change can break them even in an app that never calls this one.", "", ...later.map((h) => `- After ${h.beside.title}: ${hop(h)}`), "");
  const scopeIds = /* @__PURE__ */ new Set([...s.start.map((n) => n.id), ...s.up, ...s.down, ...s.rules.map((r) => r.id)]);
  const startIds = new Set(s.start.map((n) => n.id));
  const inPlay = (d) => d.gap.about.some((a) => startIds.has(a)) || comesUp(g, d).some((x) => startIds.has(x.useCase)) || d.sides.some((x) => x.code.some((c) => c.node && startIds.has(c.node.id))) || !!d.rule && s.direct.rules.some((r) => r.id === d.rule.id);
  const toDecide = decisions(g).filter((d) => isOpen(d) && inPlay(d));
  if (toDecide.length)
    out.push("## Nobody has decided these yet", "", "Don't pick a side yourself, and don't copy whichever one the code you are reading happens to do. Ask before you build anything they touch.", "", ...toDecide.flatMap(decisionLines), "");
  const wrong = wrongs(g).filter((w) => w.ref && (scopeIds.has(w.code.id) || w.rule && scopeIds.has(w.rule.id)));
  if (s.contradictions.length || s.falseNodes.length || wrong.length) {
    out.push("## Known false: do not repeat these", "");
    for (const w of wrong)
      out.push(`- ${wrongSentence(g, w)}`);
    for (const e of s.contradictions)
      out.push(`- ${falseSentence(g, e)}. ${e.note ?? ""}`);
    for (const n of s.falseNodes)
      out.push(`- ${g.label(n.type)} *${n.title}* (\`${n.id}\`) is known false. ${field(n, "notes") ?? field(n, "note") ?? ""}`.trimEnd());
    out.push("");
  }
  const inScope = openGaps.filter((x) => x.about.some((a) => scopeIds.has(a)));
  const reports = inScope.filter((x) => x.kind === "report");
  if (reports.length) {
    out.push("## Reported as not matching: check before relying on these", "", "Someone found, while working, that the map may be wrong here. Nobody has decided yet; the trust word has not changed.", "");
    for (const r of reports)
      out.push(`- ${reportSentence(g, r)}`);
    out.push("");
  }
  const tied = s.direct.useCases.length > 0;
  const rules = tied ? s.direct.rules : s.rules;
  const linked = tied ? s.direct.concepts : s.concepts;
  const terms = conceptsNamed(g, [...apps, ...s.start, ...rules]);
  const concepts = [...linked, ...terms.filter((c) => !linked.some((x) => x.id === c.id))].sort((a, b) => a.title.localeCompare(b.title));
  const useCases = tied ? s.direct.useCases : s.useCases;
  const personas = tied ? s.direct.personas : s.personas;
  const objectives = tied ? s.direct.objectives : s.objectives;
  if (rules.length) {
    out.push("## Rules that apply", "");
    for (const r of rules) {
      out.push(`- ${t(r)} ${r.title}: ${field(r, "statement") ?? ""}${field(r, "rationale") ? ` _Why: ${field(r, "rationale")}_` : ""}`);
      if (field(r, "applies_when"))
        out.push(`  - Applies when: ${field(r, "applies_when")}`);
      for (const c of fieldList(r, "caveats"))
        out.push(`  - Caveat: ${c}`);
    }
    out.push("");
  }
  if (concepts.length) {
    out.push("## Concepts", "");
    for (const c of concepts)
      out.push(`- **${c.title}**: ${field(c, "definition") ?? field(c, "summary") ?? ""} (${trustWord(g, c.id)}${origin(c)})`);
    out.push("");
  }
  if (useCases.length || personas.length || objectives.length) {
    out.push("## Who and why", "");
    for (const u of useCases)
      out.push(`- Use case: ${u.title} (${trustWord(g, u.id)}${origin(u)}). ${field(u, "goal") ?? ""}${reasonLine(g, u) ? ` Why: ${reasonLine(g, u)}` : ""}`);
    const guess = (n) => isInferred(n) && n.status === "proposed" ? ` (Inferred${origin(n)})` : "";
    if (personas.length)
      out.push(`- Personas: ${personas.map((p) => `${p.title}${guess(p)}`).join(", ")}`);
    const inApps = [...new Map([...s.start, ...useCases].flatMap((n) => appsOf(g, n.id)).map((a) => [a.id, a])).values()];
    if (inApps.length && !apps.length)
      out.push(`- Apps: ${inApps.map((a) => a.title).join(", ")}`);
    for (const o of objectives)
      out.push(`- Objective: ${o.title}${guess(o)}. ${field(o, "measure") ? `Measured by: ${field(o, "measure")}` : ""}`);
    out.push("");
  }
  if (tied) {
    const has = (list4, n) => list4.some((x) => x.id === n.id);
    const farUse = s.useCases.filter((u) => !has(useCases, u));
    const farRules = s.rules.filter((r) => !has(rules, r) && !s.elsewhere.some((x) => x.rule.id === r.id));
    if (s.elsewhere.length)
      out.push("## Rules other code follows here", "", "They are on the use cases this code runs in, and these pieces of code follow them.", "", ...s.elsewhere.map((x) => `- ${x.rule.title} (\`${x.rule.id}\`): ${x.by.map((n) => n.title).join(", ")}`), "");
    if (farUse.length || farRules.length) {
      out.push("## Also reached, through code that depends on this", "", "A change here can break these. Ask for their context by id before touching them.", "");
      if (farUse.length)
        out.push(`- Use cases: ${farUse.map((u) => `${u.title} (\`${u.id}\`)`).join(", ")}`);
      if (farRules.length)
        out.push(`- Rules: ${farRules.map((r) => `${r.title} (\`${r.id}\`)`).join(", ")}`);
      out.push("");
    }
  }
  const built = [...s.down].map((id) => g.byId.get(id)).filter((n) => n.type === "implementation" || n.type === "integration");
  if (built.length) {
    out.push("## Built on", "", ...built.map((n) => `- ${line(g, n)}: ${field(n, "summary") ?? ""}`), "");
  }
  const data = [...new Map(s.start.flatMap((n) => n.type === "concept" ? [n] : g.edgesOf(n.id).filter((e) => (e.type === "reads" || e.type === "writes") && e.from === n.id && g.live(e)).map((e) => g.byId.get(e.to))).map((c) => [c.id, c])).values()].map((c) => ({ c, stores: storesOf(g, c.id) })).filter((d) => d.stores.length);
  if (data.length) {
    out.push("## Data it reads and writes", "", "Code that reads or writes the same data in the same database can break when its shape or meaning changes. Data under different databases may be separate copies.", "");
    for (const { c, stores } of data) {
      out.push(`- **${c.title}** (${trustWord(g, c.id)}${origin(c)}): ${gist(c)}`);
      for (const st of stores) {
        const sides = [st.writers.length ? `written by ${st.writers.map(touchName).join(", ")}` : "", st.readers.length ? `read by ${st.readers.map(touchName).join(", ")}` : ""].filter(Boolean);
        out.push(`  - ${st.database?.title ?? "Database not recorded"}: ${sides.join("; ")}`);
      }
    }
    out.push("");
  }
  const gaps = inScope.filter((x) => x.kind !== "report" && !x.options.length && !isWhy(x));
  if (gaps.length) {
    out.push("## Open questions nobody has answered", "", ...gaps.map((x) => `- ${x.question}${x.route_to ? ` (ask ${x.route_to})` : ""}`), "");
  }
  return out.join("\n").trimEnd() + "\n";
}
function questions(g, within) {
  const inScope = (id) => !within || within.has(id);
  const sentence2 = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
  const c = coverage(g);
  const qs = [];
  const sides = new Map(decisions(g).map((d) => [d.gap, d]));
  const met = (gap) => sides.has(gap) ? comesUp(g, sides.get(gap)).map((x) => x.useCase) : [];
  const open = g.repo.gaps.filter((gap) => gap.status === "open" && !(within && gap.about.length && !gap.about.some(inScope) && !met(gap).some(inScope)));
  for (const gap of open) {
    const base = { category: gapCategory(g, gap), about: gap.about[0], routeTo: gap.route_to, gap: gap.id };
    const seen = gap.sources.length ? ` Seen in ${gap.sources.join(", ")}.` : "";
    const d = sides.get(gap);
    if (d)
      qs.push({ ...base, kind: "To decide", category: base.category ?? "business", about: d.rule?.id ?? base.about, text: `${gap.question} ${sidesText(d)}`, ask: gap.question, ...gap.notes ? { because: gap.notes } : {} });
    else if (isWhy(gap))
      qs.push({ ...base, kind: "Why", category: "business", text: `${gap.question}${gap.guess ? ` A guess: ${stop(gap.guess)}` : ""}${gap.notes ? ` ${stop(gap.notes)}` : ""}`, ask: gap.question, ...gap.guess ? { because: gap.guess } : {} });
    else if (gap.kind === "report")
      qs.push({ ...base, kind: "Doesn't match", text: reportSentence(g, gap).replace(/ Ask \S+\.$/, ""), ask: `${gap.found ?? ""} ${gap.question}`.trim(), ...gap.raised_by ? { because: `${person(gap.raised_by)} found it.` } : {} });
    else
      qs.push({ ...base, kind: "Open question", text: `${gap.question}${seen}`, ask: gap.question, ...gap.notes ? { because: gap.notes } : {} });
  }
  const fromDocs = [];
  const inferred = [];
  for (const n of g.nodes) {
    if (!inScope(n.id) || isRead(n.type))
      continue;
    const trust = g.trust(n.id);
    const owner = field(n, "owner") ?? n.review.author;
    if (trust === "needs-recheck")
      qs.push({ kind: "Needs re-check", category: nodeCategory(g, n.id), about: n.id, text: `Is this still true? ${n.title}: ${gist(n)}`, routeTo: owner });
    if (trust === "single-source")
      qs.push({ kind: "Single source", category: nodeCategory(g, n.id), about: n.id, text: `Who besides ${n.review.author ?? "the author"} can confirm "${n.title}"?` });
    const doc = docOrigin(n);
    if (trust === "inferred") {
      const why = inferredNote(n);
      inferred.push({ n: corroboration(n), q: { kind: "Inferred", category: "business", about: n.id, text: `Is this right, and why? ${n.title}. ${gist(n)} (${why}; ${(n.review.sources ?? []).join(", ")})`.replace(/\.\s*\(/, ". ("), routeTo: field(n, "owner"), ask: `Is this right, and why? ${n.title}. ${gist(n)}`, because: sentence2(why) } });
    } else if (doc && ["rule", "objective", "use_case"].includes(n.type)) {
      fromDocs.push({ date: doc.date ?? "", q: { kind: "From a document", category: "business", about: n.id, text: `Double-check: ${n.title}. ${gist(n)} (${docNote(doc)})`, routeTo: owner, ask: `Double-check: ${n.title}. ${gist(n)}`, because: sentence2(docNote(doc)) } });
    } else if (trust === "unreviewed" && (n.type === "rule" || n.type === "objective" || n.type === "app")) {
      qs.push({ kind: "Unreviewed", category: nodeCategory(g, n.id), about: n.id, text: `Confirm or correct: ${n.title}. ${gist(n)}`, routeTo: owner });
    }
  }
  qs.push(...fromDocs.sort((a, b) => a.date.localeCompare(b.date)).map((x) => x.q));
  qs.push(...inferred.sort((a, b) => b.n - a.n).map((x) => x.q));
  const ask = (kind, category, ids, text5, routeTo) => {
    for (const id of ids)
      if (inScope(id) && !isInferred(g.byId.get(id)))
        qs.push({ kind, category, about: id, text: text5(g.byId.get(id)), ...routeTo?.(g.byId.get(id)) ? { routeTo: routeTo(g.byId.get(id)) } : {} });
  };
  ask("Dark code", "technical", c.darkCode.filter((id) => !inUnreadApp(g, id)), (n) => `What is ${n.title} for, and who would notice if it stopped?`);
  ask("Nothing implements", "technical", c.orphanedUseCases, (n) => `Where is the code for "${n.title}", or isn't it built yet?`);
  ask("Nothing advances", "business", c.orphanedObjectives, (n) => `What would people do to advance "${n.title}"?`);
  const decidedAbout = new Set(decisions(g).filter(isOpen).map((d) => d.rule?.id));
  ask("Unenforced rule", "business", c.unenforcedRules.filter((id) => !decidedAbout.has(id)), (n) => `Nothing in the code follows "${n.title}". Is it done by hand, or not at all?`, (n) => field(n, "owner") ?? n.review.author);
  for (const u of g.ofType("use_case")) {
    if (!inScope(u.id) || isInferred(u))
      continue;
    if (!g.edgesOf(u.id).some((e) => e.type === "constrains" && e.to === u.id && g.live(e))) {
      qs.push({ kind: "No rules", category: "business", about: u.id, text: `What rules apply when someone wants to ${low(u.title)}?` });
    }
    if (!g.reachesType(u.id, "objective") && !reasonsFor(g, u.id).length)
      qs.push({ kind: "No objective", category: "business", about: u.id, text: `Why does the business want people to ${low(u.title)}?` });
  }
  const calls = matchCalls(g, 0);
  const callOwner = (id) => {
    const n = g.byId.get(id);
    return field(n, "owner") ?? n.review.author;
  };
  for (const c2 of calls.candidates) {
    if (!inScope(c2.from) && !inScope(c2.to))
      continue;
    const from2 = g.byId.get(c2.from).title, to = g.byId.get(c2.to).title;
    qs.push({ kind: "Possible connection", category: "technical", about: c2.from, text: `Does ${from2} call ${to}? ${from2} makes ${c2.call.route.text}${c2.call.at ? ` at ${c2.call.at}` : ""}. ${c2.reasons.join(" ")}`, routeTo: callOwner(c2.from), ask: `Does ${from2} call ${to}?`, because: `${from2} makes ${c2.call.route.text}. ${c2.reasons.join(" ")}` });
  }
  for (const u of calls.unknown) {
    if (!inScope(u.from))
      continue;
    const n = g.byId.get(u.from);
    qs.push({ kind: "Unknown dependency", category: "technical", about: u.from, text: `What serves ${u.call.route.text}, which ${n.title} calls${u.call.host ? ` at ${u.call.host}` : ""}${u.call.at ? ` (${u.call.at})` : ""}?`, routeTo: callOwner(u.from), ask: `What serves ${u.call.route.text}, which ${n.title} calls?`, ...u.call.host ? { because: `It goes to ${u.call.host}.` } : {} });
  }
  for (const a of g.ofType("app")) {
    if (!inScope(a.id))
      continue;
    const m = membersOf(g, a.id);
    if (!m.useCases.length)
      qs.push({ kind: "Nobody uses", category: "business", about: a.id, text: `Who uses ${a.title}, and what do they do in it?` });
    if (!m.code.length && g.ofType("implementation").length)
      qs.push({ kind: "Nothing built", category: "technical", about: a.id, text: `Where is the code for ${a.title}?` });
  }
  const servers = g.ofType("server");
  for (const s of servers) {
    if (!inScope(s.id))
      continue;
    const r = runningOn(g, s.id);
    if (!r.apps.length && !r.code.length && !r.databases.length)
      qs.push({ kind: "Nothing runs here", category: "technical", about: s.id, text: `What runs on ${s.title}?` });
  }
  if (servers.length) {
    for (const a of g.ofType("app")) {
      if (!inScope(a.id) || serversOf(g, a.id).length)
        continue;
      if (membersOf(g, a.id).code.some((c2) => serversOf(g, c2.id).length))
        continue;
      qs.push({ kind: "Where it runs", category: "technical", about: a.id, text: `Which servers does ${a.title} run on?` });
    }
  }
  for (const d of g.ofType("database")) {
    if (!inScope(d.id))
      continue;
    const u = usersOf(g, d.id);
    if (!u.apps.length && !u.code.length)
      qs.push({ kind: "Nothing uses it", category: "technical", about: d.id, text: `Which apps or code use ${d.title}?` });
    if (servers.length && !u.servers.length)
      qs.push({ kind: "Where it runs", category: "technical", about: d.id, text: `Which server does ${d.title} run on?` });
  }
  for (const c2 of g.ofType("concept")) {
    if (!inScope(c2.id) || isInferred(c2))
      continue;
    for (const s of unwritten(g, c2.id))
      qs.push({ kind: "Nothing writes it", category: "technical", about: c2.id, text: `What writes ${c2.title}${s.database ? ` in ${s.database.title}` : ""}? ${s.readers.map(touchName).join(", ")} ${s.readers.length > 1 ? "read" : "reads"} it.` });
  }
  return qs.map((q) => {
    const to = !q.routeTo && q.category === "business" && q.about ? appOwner(g, q.about) : void 0;
    const own = (q.kind === "Inferred" || q.kind === "Single source") && to === g.byId.get(q.about)?.review.author;
    return to && !own ? { ...q, routeTo: to } : q;
  }).map((q, i) => ({ q, i })).sort((a, b) => KIND_ORDER.indexOf(a.q.kind) - KIND_ORDER.indexOf(b.q.kind) || a.i - b.i).map((x) => x.q);
}
var waiting = (g, within) => questions(g, within).filter((q) => isWaiting(q.kind));
function serversText(g) {
  const servers = [...g.ofType("server")].sort((a, b) => a.title.localeCompare(b.title));
  if (!servers.length)
    return "No servers on the map. Add one as a `server` node and link apps or code to it with `runs_on`.";
  const out = [];
  for (const s of servers) {
    const env = typeof s.fields.environment === "string" ? ` (${s.fields.environment})` : "";
    out.push(`${s.title}${env}  ${s.id}  [${trustWord(g, s.id)}]`);
    const about = [field(s, "os"), fieldList(s, "platform").join(", "), field(s, "hosting")].filter(Boolean);
    if (about.length)
      out.push(`  ${about.join(" \xB7 ")}`);
    if (fieldList(s, "hosts").length)
      out.push(`  Hosts: ${fieldList(s, "hosts").join(", ")}`);
    if (fieldList(s, "also_called").length)
      out.push(`  Also called: ${fieldList(s, "also_called").join(", ")}`);
    const r = runningOn(g, s.id);
    if (!r.apps.length && !r.code.length && !r.databases.length)
      out.push("  Nothing recorded runs here.");
    if (r.apps.length)
      out.push(`  Apps: ${r.apps.map((a) => a.title).join(", ")}`);
    if (r.code.length)
      out.push(`  Code: ${r.code.map((c) => c.title).join(", ")}`);
    if (r.databases.length)
      out.push(`  Databases: ${r.databases.map((d) => d.title).join(", ")}`);
    out.push("");
  }
  const homeless = g.ofType("app").filter((a) => !serversOf(g, a.id).length && !membersOf(g, a.id).code.some((c) => serversOf(g, c.id).length));
  if (homeless.length)
    out.push(`Apps with no server recorded: ${homeless.map((a) => a.title).sort().join(", ")}`);
  return out.join("\n").trimEnd();
}
function databasesText(g) {
  const dbs = [...g.ofType("database")].sort((a, b) => a.title.localeCompare(b.title));
  if (!dbs.length)
    return "No databases on the map. Add one as a `database` node and link the apps or code that use it with `uses`.";
  const out = [];
  for (const d of dbs) {
    const env = typeof d.fields.environment === "string" ? ` (${d.fields.environment})` : "";
    out.push(`${d.title}${env}  ${d.id}  [${trustWord(g, d.id)}]`);
    const u = usersOf(g, d.id);
    const about = [field(d, "engine"), u.servers.length ? `on ${u.servers.map((s) => s.title).join(", ")}` : ""].filter(Boolean);
    if (about.length)
      out.push(`  ${about.join(" \xB7 ")}`);
    if (!u.apps.length && !u.code.length)
      out.push("  Nothing recorded uses it.");
    if (u.apps.length)
      out.push(`  ${u.apps.length > 1 ? `Shared by ${u.apps.length} apps` : "Apps"}: ${u.apps.map((a) => a.title).join(", ")}`);
    if (u.code.length)
      out.push(`  Code: ${u.code.map((c) => c.title).join(", ")}`);
    out.push("");
  }
  return out.join("\n").trimEnd();
}
var DEFAULT_LIMIT = 10;
var capped = (list4, limit) => limit > 0 && list4.length > limit ? { shown: list4.slice(0, limit), more: list4.length - limit } : { shown: list4, more: 0 };
function askedOf(qs, { forPerson, category }) {
  return qs.filter((q) => {
    if (forPerson && q.routeTo)
      return q.routeTo.toLowerCase() === forPerson.toLowerCase();
    return !category || q.category === category;
  });
}
function bySide(qs) {
  return [...CATEGORIES, { id: void 0, label: UNSORTED_LABEL }].map((c) => ({ label: c.label, questions: qs.filter((q) => q.category === c.id) })).filter((s) => s.questions.length).map((s) => ({ ...s, kinds: KIND_ORDER.map((kind) => ({ kind, questions: s.questions.filter((q) => q.kind === kind) })).filter((k) => k.questions.length) }));
}
function whoToAsk(qs) {
  const n = /* @__PURE__ */ new Map();
  for (const q of qs)
    if (q.routeTo)
      n.set(q.routeTo, (n.get(q.routeTo) ?? 0) + 1);
  const people2 = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([who, k]) => `${who} ${k}`);
  const open = qs.filter((q) => !q.routeTo).length;
  return [...people2, ...open ? [`nobody named ${open}`] : []].join(", ");
}
var UNSORTED_HELP = "Give each one `category: business` or `category: technical` in its file.";
var leftOut = (all, category) => {
  const n = category ? all.filter((q) => !q.category).length : 0;
  return n ? `${plural(n, "question isn't", "questions aren't")} sorted yet. ${UNSORTED_HELP}` : "";
};
function gapsText(g, limit = DEFAULT_LIMIT, asking = {}) {
  const every = questions(g), all = every.filter((q) => isWaiting(q.kind));
  const qs = askedOf(all, asking);
  const note = leftOut(all, asking.category);
  const rest = askedOf(every, asking).length - qs.length;
  const talk = rest ? `${plural(rest, "more thing is", "more things are")} worth asking somebody who is sitting down to talk: \`orbit agenda\`.` : "";
  if (!qs.length)
    return ["No open questions.", note, talk].filter(Boolean).join(" ");
  const out = [];
  for (const side of bySide(qs)) {
    out.push(`${side.label.toUpperCase()} (${side.questions.length})`, `Ask: ${whoToAsk(side.questions)}`);
    if (side.label === UNSORTED_LABEL)
      out.push(UNSORTED_HELP);
    out.push("");
    for (const { kind, questions: list4 } of side.kinds) {
      out.push(`${kind} (${list4.length})`);
      const { shown, more } = capped(list4, limit);
      for (const q of shown)
        out.push(`  ${q.text}${q.routeTo ? `  [ask ${q.routeTo}]` : ""}${q.gap ? `  ${q.gap}` : ""}`);
      if (more)
        out.push(`  \u2026and ${more} more. --limit 0 shows all; --json lists every one.`);
      out.push("");
    }
  }
  if (note)
    out.push(note);
  if (talk)
    out.push(talk);
  return out.join("\n").trimEnd();
}
function agendaMarkdown(g, topic, forPerson, limit = DEFAULT_LIMIT, category) {
  let within;
  let heading = `Interview agenda: ${g.repo.config.name}`;
  if (topic) {
    const hits = g.byId.has(topic) ? [] : search(g, topic, 6);
    const found2 = g.byId.has(topic) ? [topic] : hits.filter((h) => !h.missing.length).map((h) => h.node.id);
    const start = [...new Set(found2.flatMap((id) => {
      if (g.byId.get(id)?.type !== "app")
        return [id];
      const m = membersOf(g, id);
      return [id, ...m.useCases.map((n) => n.id), ...m.code.map((n) => n.id)];
    }))];
    if (!start.length) {
      const near = hits.slice(0, 3).map((h) => `${h.node.title} (\`${h.node.id}\`)`);
      return `Nothing on the map matches "${topic}".${near.length ? ` The closest: ${near.join(", ")}. If one of those is it, ask for the agenda by its id.` : ""} Otherwise start the interview from scratch: ask for the people involved, what they do, and the rules they follow.`;
    }
    within = new Set(start);
    for (const id of start) {
      for (const x of g.reach(id, "up"))
        within.add(x);
      for (const x of g.reach(id, "down"))
        within.add(x);
      for (const e of g.edgesOf(id))
        within.add(e.from === id ? e.to : e.from);
    }
    const s = scopeOf(g, start);
    for (const r of s.rules)
      within.add(r.id);
    heading = `Interview agenda: ${topic}`;
  }
  const all = questions(g, within);
  const qs = askedOf(all, { forPerson, category });
  const out = [`# ${heading}`, ""];
  if (forPerson)
    out.push(`For: ${forPerson}`, "");
  out.push(`${plural(qs.length, "question", "questions")}. Start at the top: the first ones hold up work, the last ones are only worth asking because the person is here.`, "");
  for (const side of bySide(qs)) {
    out.push(`## ${side.label}`, "", `Ask: ${whoToAsk(side.questions)}`, "");
    for (const { kind, questions: list4 } of side.kinds) {
      out.push(`### ${QUESTION_KINDS[kind].ask}`, "");
      const { shown, more } = capped(list4, limit);
      for (const q of shown)
        out.push(`- [ ] ${q.text}${q.routeTo ? ` _(ask ${q.routeTo})_` : ""}${q.gap ?? q.about ? ` \`${q.gap ?? q.about}\`` : ""}`);
      if (more)
        out.push(`- \u2026and ${more} more. Work through these first; --limit 0 shows all.`);
      out.push("");
    }
  }
  const note = leftOut(all, category);
  if (note)
    out.push(note);
  return out.join("\n").trimEnd() + "\n";
}

// dist/src/shared.js
var isLibrary = (n) => n?.type === "implementation" && n.fields.library === true;
var byTitle5 = (a, b) => a.title.localeCompare(b.title);
function libraryDeps(g, id) {
  return g.edgesOf(id).filter((e) => e.type === "depends_on" && e.from === id && g.follows(e, id) && isLibrary(g.byId.get(e.to))).map((e) => e.to);
}
function appsBuildingIn(g) {
  const out = /* @__PURE__ */ new Map();
  const note = (lib, app, direct) => {
    if (!out.has(lib))
      out.set(lib, /* @__PURE__ */ new Map());
    const m = out.get(lib);
    m.set(app, m.get(app) || direct);
  };
  for (const lib of g.nodes.filter(isLibrary))
    for (const a of appsOf(g, lib.id))
      note(lib.id, a.id, true);
  for (const code of g.ofType("implementation")) {
    const apps = appsOf(g, code.id).filter((a) => a.type === "app");
    if (!apps.length)
      continue;
    const seen = /* @__PURE__ */ new Set([code.id]);
    let frontier = libraryDeps(g, code.id).map((id) => ({ id, direct: !isLibrary(code) }));
    while (frontier.length) {
      const next = [];
      for (const f of frontier) {
        if (seen.has(f.id))
          continue;
        seen.add(f.id);
        for (const a of apps)
          note(f.id, a.id, f.direct);
        for (const d of libraryDeps(g, f.id))
          next.push({ id: d, direct: false });
      }
      frontier = next;
    }
  }
  return out;
}
function appsBuilding(g, id) {
  return [...appsBuildingIn(g).get(id)?.keys() ?? []].map((a) => g.byId.get(a)).sort(byTitle5);
}
function librariesOf(g, appId) {
  return [...appsBuildingIn(g)].filter(([, apps]) => apps.has(appId)).map(([lib]) => g.byId.get(lib)).sort(byTitle5);
}
function sharedIds(g) {
  const out = /* @__PURE__ */ new Set();
  for (const [lib, apps] of appsBuildingIn(g))
    if (apps.size >= 2 && g.byId.get(lib)?.status !== "contradicted")
      out.add(lib);
  return out;
}
function portOrder(g) {
  const out = /* @__PURE__ */ new Map();
  const libs = g.nodes.filter(isLibrary).map((n) => n.id);
  let index = 0;
  const idx = /* @__PURE__ */ new Map(), low2 = /* @__PURE__ */ new Map(), stack = [], on = /* @__PURE__ */ new Set();
  const groupOf = /* @__PURE__ */ new Map();
  const visit = (v) => {
    idx.set(v, index);
    low2.set(v, index);
    index++;
    stack.push(v);
    on.add(v);
    for (const w of libraryDeps(g, v)) {
      if (!idx.has(w)) {
        visit(w);
        low2.set(v, Math.min(low2.get(v), low2.get(w)));
      } else if (on.has(w))
        low2.set(v, Math.min(low2.get(v), idx.get(w)));
    }
    if (low2.get(v) === idx.get(v)) {
      const group = [];
      let w;
      do {
        w = stack.pop();
        on.delete(w);
        group.push(w);
      } while (w !== v);
      for (const m of group)
        groupOf.set(m, group);
    }
  };
  for (const v of libs)
    if (!idx.has(v))
      visit(v);
  const orderOf = (v, path = /* @__PURE__ */ new Set()) => {
    if (out.has(v))
      return out.get(v).order;
    const group = groupOf.get(v) ?? [v];
    const outside = new Set(group.flatMap((m) => libraryDeps(g, m)).filter((d) => !group.includes(d)));
    const order = 1 + Math.max(0, ...[...outside].map((d) => orderOf(d, path)));
    const cycle = group.length > 1 || libraryDeps(g, v).includes(v);
    for (const m of group)
      out.set(m, { order, cycle });
    return order;
  };
  for (const v of libs)
    orderOf(v);
  return out;
}
function sharedCode(g) {
  const building = appsBuildingIn(g);
  const orders = portOrder(g);
  const ids = sharedIds(g);
  const out = [];
  for (const id of ids) {
    const node = g.byId.get(id);
    const deps = g.edgesOf(id).filter((e) => e.type === "depends_on" && e.from === id && g.follows(e, id)).map((e) => g.byId.get(e.to)).filter(Boolean);
    out.push({
      node,
      apps: [...building.get(id)].map(([a, direct]) => ({ app: g.byId.get(a), direct })).sort((x, y) => byTitle5(x.app, y.app)),
      belongsTo: appsOf(g, id),
      usedBy: g.edgesOf(id).filter((e) => e.type === "depends_on" && e.to === id && g.follows(e, id)).map((e) => g.byId.get(e.from)).sort(byTitle5),
      builds: deps.filter(isLibrary).sort(byTitle5),
      calls: deps.filter((n) => !isLibrary(n)).sort(byTitle5),
      databases: databasesOf(g, id),
      knownFalse: g.edgesOf(id).filter((e) => e.from === id && e.status === "contradicted"),
      wrong: wrongs(g).filter((w) => w.ref && w.code.id === id),
      ...orders.get(id)
    });
  }
  return out.sort((a, b) => b.apps.length - a.apps.length || byTitle5(a.node, b.node));
}
function sharedText(g) {
  const all = sharedCode(g);
  if (!all.length)
    return g.nodes.some(isLibrary) ? "No library is built into more than one app yet. A library becomes shared code when code in two or more apps depends on it." : "No libraries on the map. Mark code that runs only inside what builds it in (an include file, a class library, a COM component) with `library: true`, and link the code that builds it in with `depends_on`.";
  const names2 = (xs) => xs.map((x) => x.title).join(", ");
  const out = [`${all.length} ${all.length === 1 ? "library is" : "libraries are"} built into more than one app.`, ""];
  for (const s of all) {
    out.push(`${s.node.title}  ${s.node.id}  [${trustWord(g, s.node.id)}]`);
    const direct = s.apps.filter((a) => a.direct).map((a) => a.app);
    const through = s.apps.filter((a) => !a.direct).map((a) => a.app);
    out.push(`  Built into ${s.apps.length} apps: ${[names2(direct), through.length ? `through other libraries: ${names2(through)}` : ""].filter(Boolean).join("; ")}`);
    const others = s.apps.map((a) => a.app).filter((a) => !s.belongsTo.some((b) => b.id === a.id));
    if (s.belongsTo.length && others.length)
      out.push(`  Belongs to ${names2(s.belongsTo)}; ${names2(others)} ${others.length === 1 ? "reaches" : "reach"} into it.`);
    if (s.builds.length)
      out.push(`  Builds in: ${names2(s.builds)}`);
    if (s.calls.length)
      out.push(`  Calls: ${names2(s.calls)}`);
    if (s.databases.length)
      out.push(`  Keeps data in: ${names2(s.databases)}`);
    for (const w of s.wrong)
      out.push(`  Known false: ${wrongSentence(g, w).replace(/`/g, "")}`);
    for (const e of s.knownFalse)
      out.push(`  Known false: ${falseSentence(g, e).replace(/\.$/, "")}.${e.note ? ` ${e.note}` : ""}`);
    out.push("");
  }
  const orders = [...new Set(all.map((s) => s.order))].sort((a, b) => a - b);
  out.push("Port order (nothing moves before what it builds in):");
  for (const o of orders) {
    const here = all.filter((s) => s.order === o).map((s) => s.node).sort(byTitle5);
    const cycle = all.some((s) => s.order === o && s.cycle);
    out.push(`  ${o}. ${names2(here)}${cycle ? " (some of these build each other in: move them together)" : ""}`);
  }
  return out.join("\n");
}

// dist/src/steps.js
var COUNTED = ["sessions", "visits", "requests"];
var isRaw2 = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var str2 = (v) => typeof v === "string" && v.trim() ? v.trim() : void 0;
var list = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((x) => typeof x === "string");
var maps = (v) => Array.isArray(v) ? v.filter(isRaw2) : [];
var counts = (v) => new Map(Object.entries(isRaw2(v) ? v : {}).filter((e) => typeof e[1] === "number"));
var tableOf = (ref) => {
  const cut = ref.indexOf(".");
  return cut < 0 ? { db: "", name: ref } : { db: `database:${ref.slice(0, cut)}`, name: ref.slice(cut + 1) };
};
var tableName = (t) => `${t.db.replace(/^database:/, "")}.${t.name}`;
var toStep = (s, read2) => ({
  id: str2(s.id) ?? "",
  title: str2(s.title) ?? "",
  person: str2(s.person),
  system: str2(s.system),
  app: str2(s.app),
  sideTrip: s.side_trip === true || !!str2(s.when),
  ...str2(s.when) ? { when: str2(s.when) } : {},
  read: read2,
  code: list(s.code),
  calls: list(s.calls),
  reads: list(s.reads).map(tableOf),
  changes: list(s.changes).map(tableOf),
  at: list(s.at)
});
var besideReading = (own, read2) => (s) => !read2.length || !!s.app && read2.every((r) => r.app && r.app !== s.app);
function stepsOf(n) {
  const read2 = maps(n.reading?.steps).map((s) => toStep(s, true));
  const own = maps(n.fields.steps).map((s) => toStep(s, s.evidence === "inferred"));
  return [...read2, ...own.filter(besideReading(own, read2))];
}
var toTraffic = (t) => ({
  source: str2(t.source) ?? "",
  from: str2(t.from) ?? "",
  to: str2(t.to) ?? "",
  counted: str2(t.counted) ?? "",
  app: str2(t.app),
  steps: counts(t.steps),
  arrivesFrom: counts(t.arrives_from)
});
function trafficOf(n) {
  const read2 = maps(n.reading?.traffic).map(toTraffic), own = maps(n.fields.traffic).map(toTraffic);
  return [...read2, ...own.filter(besideReading(own, read2))];
}
var statedSteps = (n) => maps(n.fields.steps).map((s) => toStep(s, s.evidence === "inferred")).filter((s) => !s.read).map(({ id, title, person: person2, system, app, sideTrip }) => ({ id, title, person: person2, system, app, sideTrip }));
var byAddress = /* @__PURE__ */ new WeakMap();
function atAddress(g) {
  let had = byAddress.get(g);
  if (!had) {
    had = /* @__PURE__ */ new Map();
    for (const u of g.ofType("use_case"))
      for (const s of stepsOf(u))
        for (const a of s.at)
          had.set(a.toLowerCase(), (had.get(a.toLowerCase()) ?? /* @__PURE__ */ new Set()).add(`${u.id} ${s.id}`));
    byAddress.set(g, had);
  }
  return had;
}
var sharingPage = (g, s) => Math.max(1, ...s.at.map((a) => atAddress(g).get(a.toLowerCase())?.size ?? 1));
var SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var DAY = /^\d{4}-\d{2}-\d{2}$/;
var STEP_KEYS = ["id", "title", "person", "system", "app", "side_trip", "when", "evidence", "stamp", "code", "calls", "reads", "changes", "at"];
var TRAFFIC_KEYS = ["source", "from", "to", "counted", "app", "steps", "arrives_from"];
var CODE_REF = /^code:[^/\s]+\/\S/;
var listOfText = (v) => v == null || Array.isArray(v) && v.every((x) => typeof x === "string");
function stepProblems(n, typeOf, reading = false) {
  const out = [];
  const err = (message) => out.push({ level: "error", message });
  const warn = (message) => out.push({ level: "warning", message });
  const { steps, traffic } = reading ? { steps: n.reading?.steps, traffic: n.reading?.traffic } : n.fields;
  if (reading && n.reading) {
    if (!DAY.test(n.reading.on))
      err("A reading needs `read`: the day the code was read, like 2026-12-24.");
    for (const [repo, commit] of Object.entries(n.reading.commits))
      if (!/^[0-9a-f]{7,40}$/i.test(commit))
        err(`\`commits.${repo}\` is the commit that was read, in quotes, like "3f2a9c1".`);
    for (const a of n.reading.nothing_in)
      if (typeOf(a) !== "app")
        err(`\`nothing_in\` names ${a}, which isn't an app on the map.`);
    if (steps == null && !n.reading.nothing_in.length)
      err("A reading needs `steps`, or `nothing_in` with the apps whose code doesn't do this.");
  }
  if (steps == null && traffic == null)
    return out;
  if (n.type !== "use_case") {
    err(`Only use cases have \`${steps != null ? "steps" : "traffic"}\`.`);
    return out;
  }
  const apps = n.links.filter((l) => l.type === "happens_in" && l.status !== "contradicted").map((l) => l.to);
  const appProblem = (where2, app) => {
    if (app == null)
      return;
    if (typeof app !== "string" || typeOf(app) !== "app")
      err(`${where2}: \`app\` is the id of an app on the map, like app:online-shop.`);
    else if (!apps.includes(app))
      warn(`${where2} is in ${app}, but this use case has no \`happens_in\` link to it.`);
  };
  if (steps != null && (!Array.isArray(steps) || !steps.every(isRaw2)))
    err("`steps` is a list, in order, and each step has an `id` and a `title`.");
  else if (steps != null) {
    const ids = /* @__PURE__ */ new Set();
    const begun = /* @__PURE__ */ new Set();
    for (const [i, s] of steps.entries()) {
      const id = str2(s.id);
      const where2 = `Step ${id ?? i + 1}`;
      if (!id || !SLUG.test(id))
        err(`Step ${i + 1} needs an \`id\` in lower-case-words.`);
      else if (ids.has(id))
        err(`Two steps have the id ${id}.`);
      else
        ids.add(id);
      if (!str2(s.title))
        err(`${where2} needs a \`title\`: what the person is doing.`);
      for (const k of ["person", "system", "when"])
        if (s[k] != null && typeof s[k] !== "string")
          err(`${where2}: \`${k}\` is text.`);
      if (s.side_trip != null && typeof s.side_trip !== "boolean")
        err(`${where2}: \`side_trip\` is true or false.`);
      const read2 = reading || s.evidence === "inferred";
      if (reading && s.evidence != null)
        err(`${where2}: leave \`evidence\` out. Everything in a reading was read from the code.`);
      else if (s.evidence != null && s.evidence !== "inferred")
        err(`${where2}: \`evidence\` is only \`inferred\`. Leave it out when a person said it.`);
      if (!listOfText(s.code) || list(s.code).some((c) => !CODE_REF.test(c)))
        err(`${where2}: \`code\` is a list like [code:shop/src/Cart.cs#AddLine].`);
      if (read2 && !list(s.code).length && !list(s.at).length)
        err(`${where2} needs \`code\` or \`at\`: what it was read from.`);
      if (!listOfText(s.at) || list(s.at).some((a) => !a.startsWith("/")))
        err(`${where2}: \`at\` is a list of addresses that start with /, without the site's name.`);
      else if (list(s.at).some((a) => /[?#]/.test(a)))
        err(`${where2}: leave out everything from the \`?\` in \`at\`. What follows it is often about a person.`);
      for (const k of ["reads", "changes"]) {
        if (!listOfText(s[k]))
          err(`${where2}: \`${k}\` is a list of tables, like [trade-desk-db.tblTiers].`);
        else
          for (const t of list(s[k])) {
            const table = tableOf(t);
            if (!table.db || !table.name)
              err(`${where2}: \`${k}\` names ${t}. Write the database first: trade-desk-db.${t || "tblTiers"}.`);
            else if (typeOf(table.db) !== "database")
              err(`${where2}: \`${k}\` names ${t}, and there is no ${table.db} on the map. Add the database first; a name for it is enough.`);
          }
      }
      if (!listOfText(s.calls))
        err(`${where2}: \`calls\` is a list, like [integration:paygate].`);
      else
        for (const c of list(s.calls)) {
          const type = typeOf(c);
          if (type && type !== "integration" && type !== "implementation")
            err(`${where2} calls ${c}. \`calls\` is for third parties and other code.`);
          else if (!type && /^[a-z_]+:\S+$/.test(c))
            err(`${where2} calls ${c}, which isn't on the map. If nobody knows what it is yet, write its name in plain words.`);
        }
      appProblem(where2, s.app);
      if (s.app == null && apps.length > 1)
        warn(`${where2} doesn't say which app it is in, and this use case happens in ${apps.length}. Add \`app\`.`);
      const app = str2(s.app) ?? "", sometimes = s.side_trip === true || !!str2(s.when);
      if (sometimes && !begun.has(app))
        err(`${where2} only happens sometimes, so it comes after the step it happens from.`);
      begun.add(app);
      for (const u of unreadIn(Object.keys(s), STEP_KEYS, "steps[].")) {
        const [name2, meant] = [u.path, u.meant ?? ""].map((p) => p.replace("steps[].", ""));
        if (u.holdsBack && !reading)
          err(`${where2}: Orbit doesn't read \`${name2}\`. Did you mean \`${meant}\`? Without it this step reads as something a person described.`);
        else
          warn(`${where2}: Orbit doesn't read \`${name2}\`. ${meant ? `Did you mean \`${meant}\`?` : `A step has ${STEP_KEYS.filter((k) => k !== "stamp").join(", ")}; start a field of your own with \`x-\`.`}`);
      }
    }
  }
  if (traffic != null && (!Array.isArray(traffic) || !traffic.every(isRaw2)))
    err("`traffic` is a list, and each entry has `source`, `from`, `to`, `counted` and `steps`.");
  else if (traffic != null) {
    const known = new Map(stepsOf(n).map((s) => [s.id, s]));
    for (const [i, t] of traffic.entries()) {
      const where2 = `traffic[${i}]`;
      if (!str2(t.source))
        err(`${where2} needs a \`source\`: where it was counted, like "Web server logs".`);
      const from2 = str2(t.from) ?? "", to = str2(t.to) ?? "";
      if (!DAY.test(from2) || !DAY.test(to))
        err(`${where2} needs \`from\` and \`to\`, the days it covers, like 2026-11-01. A count with no dates misleads whoever reads it later.`);
      else if (from2 > to)
        err(`${where2}: \`from\` is after \`to\`.`);
      if (!COUNTED.includes(t.counted))
        err(`${where2}: \`counted\` is ${COUNTED.join(", ")}.`);
      appProblem(where2, t.app);
      for (const k of ["steps", "arrives_from"]) {
        const v = t[k];
        if (v == null) {
          if (k === "steps")
            err(`${where2} needs \`steps\`: a count for each step id.`);
          continue;
        }
        if (!isRaw2(v) || !Object.values(v).every((x) => Number.isInteger(x) && x >= 0))
          err(`${where2}: \`${k}\` holds whole numbers by ${k === "steps" ? "step id" : "name"}.`);
      }
      for (const id of Object.keys(isRaw2(t.steps) ? t.steps : {})) {
        const s = known.get(id);
        if (!s)
          err(`${where2} counts ${id}, which is not a step here.`);
        else if (s.app && str2(t.app) !== s.app)
          err(`${where2} counts ${id}, which is in ${s.app}. Give the entry \`app: ${s.app}\`.`);
      }
      if (Object.keys(isRaw2(t.arrives_from) ? t.arrives_from : {}).some((k) => /[?#]/.test(k)))
        err(`${where2}: leave out everything from the \`?\` in \`arrives_from\`. What follows it is often about a person.`);
      for (const u of unreadIn(Object.keys(t), TRAFFIC_KEYS))
        warn(`${where2}: Orbit doesn't read \`${u.path}\`. An entry has ${TRAFFIC_KEYS.join(", ")}; start a field of your own with \`x-\`.`);
    }
  }
  return out;
}
var REF = /^code:([^/]+)\/([^#]+)(?:#(.+))?/;
var refOf = (code) => {
  const m = code.match(REF);
  return m ? { repo: m[1], path: m[2], ...m[3] ? { symbol: m[3] } : {} } : null;
};
var refsOf = (s) => s.code.map(refOf).filter((r) => !!r);
function sameCode(a, b) {
  const [x, y] = [refOf(a), refOf(b)];
  return !!x && !!y && x.repo === y.repo && x.path === y.path && (!x.symbol || !y.symbol || x.symbol === y.symbol);
}
var holds = (n, r) => field(n, "repo") === r.repo && matchesAny(r.path, fieldList(n, "paths"));
var holding = /* @__PURE__ */ new WeakMap();
function nodesHolding(g, place) {
  let had = holding.get(g);
  if (!had) {
    const byRepo = /* @__PURE__ */ new Map();
    for (const n of g.ofType("implementation")) {
      const repo = field(n, "repo");
      if (repo && n.status !== "contradicted")
        byRepo.set(repo, [...byRepo.get(repo) ?? [], n]);
    }
    holding.set(g, had = { byRepo, found: /* @__PURE__ */ new Map() });
  }
  const key2 = `${place.repo}/${place.path}`;
  const known = had.found.get(key2);
  if (known)
    return known;
  const longest = (n) => Math.max(0, ...fieldList(n, "paths").filter((p) => matchesAny(place.path, [p])).map((p) => p.length));
  const found2 = (had.byRepo.get(place.repo) ?? []).filter((n) => holds(n, place)).sort((a, b) => longest(b) - longest(a) || a.id.localeCompare(b.id));
  had.found.set(key2, found2);
  return found2;
}
function nodeAt(g, code) {
  const place = refOf(code);
  return (place && nodesHolding(g, place)[0]) ?? null;
}
var nodesBehind = (g, s) => [...new Set(refsOf(s).flatMap((r) => nodesHolding(g, r)))].sort((a, b) => a.id.localeCompare(b.id));
var trueOf = (e, files) => !e.at?.length || e.at.map((a) => a.split("#")).some(([path, symbol]) => files.some((f) => f.path === path && (!symbol || !f.symbol || f.symbol === symbol)));
function needsOf(g, code, files) {
  const seen = /* @__PURE__ */ new Set([code.id]);
  const out = [];
  const queue = [code];
  for (let at = queue.shift(); at; at = queue.shift()) {
    const inside = at === code || isLibrary(at);
    const links2 = inside ? g.edgesOf(at.id).filter((e) => e.from === at.id && (at !== code || trueOf(e, files))) : [];
    out.push({ node: at, links: links2 });
    for (const e of links2) {
      const to = g.byId.get(e.to);
      if (e.type !== "depends_on" || !to || seen.has(to.id) || !g.live(e))
        continue;
      seen.add(to.id);
      queue.push(to);
    }
  }
  return out;
}
function journeysOf(g, useCase) {
  const steps = stepsOf(useCase);
  return [...new Set(steps.map((s) => s.app))].map((appId) => {
    const traffic = trafficOf(useCase).filter((t) => t.app === appId).sort((a, b) => b.to.localeCompare(a.to))[0] ?? null;
    let n = 0;
    const here = steps.filter((s) => s.app === appId).map((s) => ({ ...s, n: s.sideTrip ? null : ++n, count: traffic?.steps.get(s.id) ?? null, sharing: sharingPage(g, s), nodes: nodesBehind(g, s) }));
    const needs = /* @__PURE__ */ new Map(), data = /* @__PURE__ */ new Map(), rules = /* @__PURE__ */ new Map();
    const add = (to, node, step, writes = false, wrong) => {
      const key2 = node.id + (wrong === void 0 ? "" : " known false");
      const had = to.get(key2) ?? { node, steps: [], ...wrong === void 0 ? {} : { wrong } };
      if (!had.steps.includes(step))
        had.steps.push(step);
      if (writes && !had.writes?.includes(step))
        had.writes = [...had.writes ?? [], step];
      to.set(key2, had);
    };
    for (const s of here)
      for (const code of s.nodes)
        for (const x of needsOf(g, code, refsOf(s).filter((r) => holds(code, r)))) {
          add(needs, x.node, s.id);
          for (const e of x.links) {
            const to = g.byId.get(e.to);
            if (!to)
              continue;
            if (e.type === "enforces" && e.status === "contradicted")
              add(rules, to, s.id, false, e.note ?? "Recorded as known false.");
            if (!g.live(e))
              continue;
            if (e.type === "reads" || e.type === "writes")
              add(data, to, s.id, e.type === "writes");
            if (e.type === "uses")
              add(data, to, s.id);
            if (e.type === "enforces")
              add(rules, to, s.id);
          }
        }
    return { app: appId && g.byId.get(appId) || null, read: here.some((s) => s.read) ? useCase.reading?.on ?? "" : null, steps: here, traffic, needs: [...needs.values()], data: [...data.values()], rules: [...rules.values()] };
  });
}
var inUnreadApp = (g, id) => appsOf(g, id).some((a) => {
  const { useCases } = membersOf(g, a.id);
  return useCases.length > 0 && !useCases.some((u) => u.reading?.nothing_in.includes(a.id) || stepsOf(u).some((s) => s.app === a.id || !s.app && appsOf(g, u.id).length === 1));
});
var whenWords = (when) => when.replace(/\.$/, "").replace(/^(The|A|An|They|Their|It|Its|There|This|That|No|Nobody|Nothing|Someone|Somebody|Any|More|Fewer|Less|Only)\b/, (w) => w.toLowerCase());
var stepLabel = (s) => s.n !== null ? `${s.n}. ${s.title}` : s.when ? `When ${whenWords(s.when)}: ${s.title}` : `Sometimes: ${s.title}`;
var trafficNote = (t) => `${t.counted.charAt(0).toUpperCase()}${t.counted.slice(1)} counted from ${t.source}, ${t.from} to ${t.to}`;
var journeyFrom = (j) => j.read === null ? "a person described it" : j.read ? `read from the code on ${j.read}` : "read from the code";
function journeyLines(j, g) {
  const out = [];
  const name2 = (id) => g?.byId.get(id)?.title ?? id;
  for (const s of j.steps) {
    const words2 = [s.person, s.system ? `The system: ${s.system}` : ""].filter(Boolean).join(" ");
    const count = s.count !== null && j.traffic ? `${s.count} ${j.traffic.counted}${s.sharing > 1 ? `, for a page ${s.sharing} steps share` : ""}` : "";
    const facts = [
      count,
      s.code.length ? s.code.map((c) => `\`${c.slice(5)}\``).join(", ") : "",
      s.calls.length ? `calls ${s.calls.map(name2).join(", ")}` : "",
      s.reads.length ? `reads ${s.reads.map(tableName).join(", ")}` : "",
      s.changes.length ? `changes ${s.changes.map(tableName).join(", ")}` : ""
    ].filter(Boolean);
    out.push(`- ${stepLabel(s)}${words2 ? `: ${words2}` : ""}${facts.length ? ` (${facts.join("; ")})` : ""}`);
  }
  if (j.traffic)
    out.push(`- ${trafficNote(j.traffic)}.`);
  return out;
}
function stepsTouched(g, files, repoName) {
  const changed = new Set(files.map((f) => f.replace(/\\/g, "/").replace(/^\.\//, "")));
  const hit = (s) => refsOf(s).some((r) => (!repoName || r.repo === repoName) && changed.has(r.path));
  return g.ofType("use_case").filter((u) => u.status !== "contradicted" && stepsOf(u).some(hit)).sort((a, b) => a.title.localeCompare(b.title)).flatMap((useCase) => journeysOf(g, useCase).flatMap((j) => j.steps.filter(hit).map((step) => ({ useCase, app: j.app, step }))));
}
var touchedLine = (t) => `${t.useCase.title}${t.app ? `, in ${t.app.title}` : ""}: ${stepLabel(t.step)}`;

// dist/src/graph.js
var Graph = class _Graph {
  repo;
  byId = /* @__PURE__ */ new Map();
  edges = [];
  linkTypes = /* @__PURE__ */ new Map();
  nodeTypes = /* @__PURE__ */ new Map();
  touching = /* @__PURE__ */ new Map();
  constructor(repo) {
    this.repo = repo;
    for (const t of repo.config.types)
      this.nodeTypes.set(t.id, t);
    for (const l of repo.config.links)
      this.linkTypes.set(l.id, l);
    for (const n of repo.nodes)
      if (!this.byId.has(n.id))
        this.byId.set(n.id, n);
    for (const n of repo.nodes) {
      for (const l of n.links) {
        if (!this.byId.has(l.to))
          continue;
        this.add(n.id, l);
      }
    }
    this.addWhatStepsRun();
  }
  add(from2, l) {
    const e = { ...l, from: from2, up: this.linkTypes.get(l.type)?.up ?? "none" };
    this.edges.push(e);
    for (const id of [e.from, e.to]) {
      if (!this.touching.has(id))
        this.touching.set(id, []);
      this.touching.get(id).push(e);
    }
  }
  /**
   * Code a use case's steps run delivers it, so nobody has to link the two as well. A library doesn't: it is reached
   * through the code that builds it in.
   */
  addWhatStepsRun() {
    for (const u of this.ofType("use_case")) {
      const run = stepsOf(u).flatMap((s) => s.read ? s.code : []).map(refOf).flatMap((r) => r ? nodesHolding(this, r) : []);
      const linked = new Set(this.edgesOf(u.id).filter((e) => e.type === "realizes").map((e) => e.from));
      for (const n of new Set(run))
        if (!linked.has(n.id) && n.fields.library !== true)
          this.add(n.id, { to: u.id, type: "realizes", status: "proposed", evidence: "observed" });
    }
  }
  get nodes() {
    return [...this.byId.values()];
  }
  ofType(type) {
    return this.nodes.filter((n) => n.type === type);
  }
  edgesOf(id) {
    return this.touching.get(id) ?? [];
  }
  trust(id) {
    return trustOf(this.byId.get(id));
  }
  label(type) {
    return this.nodeTypes.get(type)?.label ?? type;
  }
  /** [lower, upper] ends of a link, or null for a sideways link. */
  static upEnds(e) {
    if (e.up === "forward")
      return [e.from, e.to];
    if (e.up === "reverse")
      return [e.to, e.from];
    return null;
  }
  /**
   * True when a link can be followed from `id`: the link isn't known false and neither is the node at its other
   * end. A path stops at something recorded as wrong, so nothing is justified through it. Starting at a known-false
   * node still works, to show what it claimed.
   */
  follows(e, id) {
    if (e.status === "contradicted")
      return false;
    const other = e.from === id ? e.to : e.from;
    return this.byId.get(other)?.status !== "contradicted";
  }
  /** True when a link can be followed at all: neither it nor the node at either end is known false. */
  live(e) {
    return e.status !== "contradicted" && this.byId.get(e.from)?.status !== "contradicted" && this.byId.get(e.to)?.status !== "contradicted";
  }
  /**
   * Neighbors one step toward the people (up) or toward the code (down). Known-false links, and links to
   * known-false nodes, are never followed. `only` narrows the links followed, e.g. to confirmed ones.
   */
  neighbors(id, dir, only) {
    const out = [];
    for (const e of this.edgesOf(id)) {
      if (!this.follows(e, id))
        continue;
      if (only && !only(e))
        continue;
      const ends2 = _Graph.upEnds(e);
      if (!ends2)
        continue;
      if (dir === "up" && ends2[0] === id)
        out.push(ends2[1]);
      if (dir === "down" && ends2[1] === id)
        out.push(ends2[0]);
    }
    return out;
  }
  /** Breadth-first layers from a node: id -> distance and the nodes one step closer to the start. */
  layers(start, dir, only) {
    const info = /* @__PURE__ */ new Map([[start, { d: 0, parents: [] }]]);
    let frontier = [start];
    while (frontier.length) {
      const next = [];
      for (const id of frontier) {
        const d = info.get(id).d;
        for (const nb of this.neighbors(id, dir, only)) {
          const inf = info.get(nb);
          if (!inf) {
            info.set(nb, { d: d + 1, parents: [id] });
            next.push(nb);
          } else if (inf.d === d + 1 && !inf.parents.includes(id))
            inf.parents.push(id);
        }
      }
      frontier = next;
    }
    info.delete(start);
    return info;
  }
  reach(start, dir, only) {
    return new Set(this.layers(start, dir, only).keys());
  }
  reachesType(start, type, only) {
    for (const id of this.reach(start, "up", only))
      if (this.byId.get(id)?.type === type)
        return true;
    return false;
  }
  /** Every path from a node up to a node with no further up-links (a persona or objective, normally). Shortest first. */
  pathsUp(start, limit = 50) {
    const out = [];
    const cap = limit * 10;
    const walk = (id, path) => {
      if (out.length >= cap)
        return;
      const ups = this.neighbors(id, "up").filter((x) => !path.includes(x));
      if (!ups.length) {
        if (path.length > 1)
          out.push(path);
        return;
      }
      for (const u of ups)
        walk(u, [...path, u]);
    };
    walk(start, [start]);
    return out.map((p, i) => ({ p, i })).sort((a, b) => a.p.length - b.p.length || a.i - b.i).slice(0, limit).map((x) => x.p);
  }
};
var field = (n, key2) => {
  const v = n.fields[key2];
  return typeof v === "string" ? v : void 0;
};
var fieldList = (n, key2) => {
  const v = n.fields[key2];
  return Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : [];
};

// dist/src/merge.js
var import_yaml2 = __toESM(require_dist(), 1);
import { existsSync as existsSync2, readFileSync as readFileSync2, unlinkSync, writeFileSync } from "node:fs";
import { join as join2 } from "node:path";

// dist/src/today.js
var today = (now = /* @__PURE__ */ new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((x) => String(x).padStart(2, "0")).join("-");

// dist/src/merge.js
var str3 = (v) => typeof v === "string" ? v : v == null ? void 0 : String(v);
var entries = (v) => Array.isArray(v) ? v.map((x) => typeof x === "string" ? { id: x } : x ?? {}) : [];
var replacesOf = (n) => entries(n.fields.replaces).map((e) => ({ id: str3(e.id) ?? "", title: str3(e.title), text: str3(e.text), by: str3(e.by), on: str3(e.on) }));
var distinctOf = (n) => entries(n.fields.distinct_from).map((e) => ({ id: str3(e.id) ?? "", reason: str3(e.reason), by: str3(e.by) }));
function mergedInto(repo) {
  const m = /* @__PURE__ */ new Map();
  for (const n of repo.nodes)
    for (const r of replacesOf(n))
      if (r.id)
        m.set(r.id, n.id);
  return m;
}
var saidDistinct = (a, b) => distinctOf(a).some((d) => d.id === b.id) || distinctOf(b).some((d) => d.id === a.id);
var MergeError = class extends Error {
};
var FORMAT = { lineWidth: 0, flowCollectionPadding: false };
function readDoc(root, file) {
  return (0, import_yaml2.parseDocument)(readFileSync2(join2(root, file), "utf8"));
}
function seqAt(doc, key2) {
  const v = doc.get(key2, true);
  if ((0, import_yaml2.isSeq)(v))
    return v;
  const seq = doc.createNode([]);
  doc.set(key2, seq);
  return seq;
}
var itemGet = (item, key2) => {
  if (!(0, import_yaml2.isMap)(item))
    return void 0;
  const v = item.get(key2);
  return (0, import_yaml2.isScalar)(v) ? str3(v.value) : str3(v);
};
function merge(root, fromId, intoId, opts = {}) {
  const repo = load(root);
  const byId = new Map(repo.nodes.map((n) => [n.id, n]));
  const from2 = byId.get(fromId);
  const into = byId.get(intoId);
  if (fromId === intoId)
    throw new MergeError("Those are the same id; there is nothing to merge.");
  if (!from2)
    throw new MergeError(`No node "${fromId}".${mergedInto(repo).has(fromId) ? ` It was already merged into ${mergedInto(repo).get(fromId)}.` : ""}`);
  if (!into)
    throw new MergeError(`No node "${intoId}".`);
  if (from2.type !== into.type)
    throw new MergeError(`${fromId} is a ${from2.type} and ${intoId} is a ${into.type}. Only things of the same type can be the same thing.`);
  if (from2.status === "contradicted")
    throw new MergeError(`${fromId} is recorded as known false. Merging it would lose that; link the two instead, or record the other one as known false too.`);
  const reviewed = (n) => n.status === "confirmed";
  if (reviewed(from2) && !reviewed(into)) {
    throw new MergeError(`${fromId} is ${TRUST_WORDS[trustOf(from2)]} and ${intoId} is ${TRUST_WORDS[trustOf(into)]}. Keep the reviewed one: merge ${intoId} into ${fromId}.`);
  }
  if (!isInferred(from2) && isInferred(into)) {
    throw new MergeError(`${intoId} was inferred and ${fromId} is what a person stated. Keep the stated one: merge ${intoId} into ${fromId}.`);
  }
  if (saidDistinct(from2, into)) {
    const d = [...distinctOf(from2), ...distinctOf(into)].find((x) => x.id === fromId || x.id === intoId);
    throw new MergeError(`${d?.by ?? "Someone"} already said these are different${d?.reason ? `: ${d.reason}` : "."} Take that record off both nodes first if it was wrong.`);
  }
  const result = { changed: [], removed: [], notes: [] };
  const keyOf2 = (type, to) => `${type}>${to}`;
  const doc = readDoc(root, into.file);
  const links2 = seqAt(doc, "links");
  const have = new Set(links2.items.map((it) => keyOf2(itemGet(it, "type"), itemGet(it, "to"))));
  links2.items = links2.items.filter((it) => itemGet(it, "to") !== fromId);
  const canHoldConfirmed = into.status === "confirmed" || into.status === "stale";
  for (const l of from2.links) {
    if (l.to === intoId || have.has(keyOf2(l.type, l.to)))
      continue;
    const copy = { to: l.to, type: l.type, status: l.status === "confirmed" && !canHoldConfirmed ? "proposed" : l.status };
    if (l.note)
      copy.note = l.note;
    if (l.evidence)
      copy.evidence = l.evidence;
    if (l.at)
      copy.at = l.at;
    links2.add(doc.createNode(copy));
    have.add(keyOf2(l.type, l.to));
  }
  if (!links2.items.length)
    doc.delete("links");
  const sources = from2.review.sources ?? [];
  if (sources.length) {
    const existing = new Set(into.review.sources ?? []);
    const add = sources.filter((s) => !existing.has(s));
    if (add.length) {
      const cur = doc.getIn(["review", "sources"], true);
      if ((0, import_yaml2.isSeq)(cur))
        for (const s of add)
          cur.add(doc.createNode(s));
      else
        doc.setIn(["review", "sources"], doc.createNode([...existing, ...add]));
    }
  }
  for (const f of ["steps", "traffic"]) {
    if (from2.fields[f] == null)
      continue;
    if (into.fields.steps == null)
      doc.set(f, doc.createNode(from2.fields[f]));
    else if (f === "steps")
      result.notes.push(`${into.title} kept its own steps. ${from2.title} had steps too, in ${from2.file} before this change; bring over any that are missing.`);
  }
  const replaces = seqAt(doc, "replaces");
  const entry = { id: fromId, title: from2.title };
  const text5 = gist(from2);
  if (text5)
    entry.text = text5;
  if (opts.by)
    entry.by = opts.by;
  entry.on = opts.on ?? today();
  replaces.add(doc.createNode(entry));
  for (const r of replacesOf(from2)) {
    const e = { id: r.id };
    for (const k of ["title", "text", "by", "on"])
      if (r[k])
        e[k] = r[k];
    replaces.add(doc.createNode(e));
  }
  const intoDistinct = new Set(distinctOf(into).map((d) => d.id));
  const carried = distinctOf(from2).filter((d) => d.id !== intoId && !intoDistinct.has(d.id));
  if (carried.length) {
    const ds = seqAt(doc, "distinct_from");
    for (const d of carried)
      ds.add(doc.createNode(Object.fromEntries(Object.entries(d).filter(([, v]) => v))));
  }
  writeFileSync(join2(root, into.file), doc.toString(FORMAT));
  result.changed.push(into.file);
  if (into.status === "confirmed" && from2.links.some((l) => l.to !== intoId && l.status !== "confirmed")) {
    result.notes.push(`${into.title} is Reviewed; the links it took over from ${from2.title} keep their own trust words.`);
  }
  for (const n of repo.nodes) {
    if (n.id === fromId || n.id === intoId)
      continue;
    const pointsAt = n.links.some((l) => l.to === fromId);
    const saysDistinct = distinctOf(n).some((d2) => d2.id === fromId);
    if (!pointsAt && !saysDistinct)
      continue;
    const d = readDoc(root, n.file);
    if (pointsAt) {
      const ls = d.get("links", true);
      const seen = /* @__PURE__ */ new Set();
      ls.items = ls.items.filter((it) => {
        if (itemGet(it, "to") === fromId)
          it.set("to", intoId);
        const k = keyOf2(itemGet(it, "type"), itemGet(it, "to"));
        if (seen.has(k))
          return false;
        seen.add(k);
        return true;
      });
    }
    if (saysDistinct) {
      const ds = d.get("distinct_from", true);
      const seen = /* @__PURE__ */ new Set();
      ds.items = ds.items.filter((it) => {
        if (itemGet(it, "id") === fromId)
          it.set("id", intoId);
        const id = itemGet(it, "id");
        if (seen.has(id))
          return false;
        seen.add(id);
        return true;
      });
    }
    writeFileSync(join2(root, n.file), d.toString(FORMAT));
    result.changed.push(n.file);
  }
  for (const g of repo.gaps) {
    if (!g.about.includes(fromId))
      continue;
    const d = readDoc(root, g.file);
    const about = d.get("about", true);
    if ((0, import_yaml2.isSeq)(about)) {
      const seen = /* @__PURE__ */ new Set();
      about.items = about.items.filter((it) => {
        const v = (0, import_yaml2.isScalar)(it) ? str3(it.value) : str3(it);
        const id = v === fromId ? intoId : v;
        if (seen.has(id))
          return false;
        seen.add(id);
        if (v === fromId)
          it.value = intoId;
        return true;
      });
    } else
      d.set("about", intoId);
    writeFileSync(join2(root, g.file), d.toString(FORMAT));
    result.changed.push(g.file);
  }
  const old = join2(root, from2.file);
  if (existsSync2(old))
    unlinkSync(old);
  result.removed.push(from2.file);
  return result;
}
function distinct(root, aId, bId, reason, by) {
  const repo = load(root);
  const byId = new Map(repo.nodes.map((n) => [n.id, n]));
  const a = byId.get(aId);
  const b = byId.get(bId);
  if (aId === bId)
    throw new MergeError("Those are the same id.");
  if (!a)
    throw new MergeError(`No node "${aId}".`);
  if (!b)
    throw new MergeError(`No node "${bId}".`);
  if (!reason.trim())
    throw new MergeError("Say how they differ, in the words of the person who answered. That reason is what stops the question coming back.");
  const result = { changed: [], removed: [], notes: [] };
  for (const [self, other] of [[a, b], [b, a]]) {
    const doc = readDoc(root, self.file);
    const ds = seqAt(doc, "distinct_from");
    ds.items = ds.items.filter((it) => itemGet(it, "id") !== other.id);
    const e = { id: other.id, reason: reason.trim() };
    if (by)
      e.by = by;
    ds.add(doc.createNode(e));
    writeFileSync(join2(root, self.file), doc.toString(FORMAT));
    result.changed.push(self.file);
  }
  return result;
}
function writeText(r) {
  const out = [...r.changed.map((f) => `changed  ${f}`), ...r.removed.map((f) => `removed  ${f}`)];
  if (r.notes.length)
    out.push("", ...r.notes);
  return out.join("\n");
}

// dist/src/safety.js
var IPV4 = /(?<![\w.#§-])(?<!\b(?:version|section|v)["'\s:=(]{0,3})((?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3})(?![\w-]|\.\d)/gi;
var IPV6 = /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|f(?:e[89ab]|[cd][0-9a-f])[0-9a-f]:(?:[0-9a-f]{0,4}:){1,6}[0-9a-f]{0,4})(?![\w:])/i;
var HARMLESS = /^(127\.|0\.0\.0\.0$|255\.255\.255\.255$)/;
var CREDENTIALS = [
  // `Password=hunter2;`, but not a placeholder (`Password=***`, `pwd=<from the vault>`, `password=${DB_PASSWORD}`).
  /\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?key|accountkey|sharedaccesskey)\s*=\s*["']?(?![\s*<{$%"'.;]|x{3,})[^\s;"']{3,}/i,
  // A sign-in inside an address: postgres://orders:hunter2@host
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:(?![*<{$%])[^\s/@]+@/i,
  // A connection string, with or without its password.
  /\b(?:data source|server|host)\s*=\s*[^;\s][^;]*;\s*(?:initial catalog|database|user id|uid|user|port)\s*=/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|xox[abprs]-[A-Za-z0-9-]{10,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]+)/
];
function leaksIn(text5) {
  const out = [];
  if ([...text5.matchAll(IPV4)].some((m) => !HARMLESS.test(m[1])) || IPV6.test(text5))
    out.push("address");
  if (CREDENTIALS.some((re) => re.test(text5)))
    out.push("credential");
  return out;
}
var strings = (v) => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
var found = (parts) => parts.flatMap(([field2, v]) => [...new Set(strings(v).flatMap(leaksIn))].map((leak) => ({ field: field2, leak })));
var nodeLeaks = (n) => found([
  ["title", n.title],
  ...Object.entries(n.fields).filter(([k]) => k !== "paths"),
  ["review.sources", n.review.sources],
  ["review.bypass", n.review.bypass],
  ["links", n.links.map((l) => [l.note, l.at])]
]);
var gapLeaks = (x) => found([["question", x.question], ["found", x.found], ["options", x.options.map(({ says, more, said_by, rule }) => [says, more, said_by, rule])], ["guess", x.guess], ["answer", [x.answer?.says, x.answer?.why]], ["notes", x.notes], ["sources", x.sources]]);
var readingLeaks = (r) => {
  const { code, ...words2 } = Object.fromEntries((Array.isArray(r.steps) ? r.steps : []).flatMap((s) => Object.entries(s ?? {})).reduce((all, [k, v]) => all.set(k, [...all.get(k) ?? [], v]), /* @__PURE__ */ new Map()));
  return found([...Object.entries(words2), ["traffic", r.traffic]]);
};
var leakMessage = ({ field: field2, leak }) => leak === "address" ? `\`${field2}\` holds a network address. Leave it out: a name, even one the team made up, is enough to say what runs where.` : `\`${field2}\` looks like it holds a password, key or connection string. Take it out. If it has been committed or shared, change it too: it stays in git's history.`;
var hasVersion = (v) => strings(v).some((s) => /\d/.test(s));

// dist/src/gap-check.js
var DAY2 = /^\d{4}-\d{2}-\d{2}$/;
var CODE_REF2 = /^code:[^/\s]+\/\S/;
function reachable(g, gap) {
  const d = decisions(g).find((x) => x.gap === gap);
  if (!d || !isOpen(d))
    return [];
  const run = g.ofType("use_case").flatMap((u) => stepsOf(u).flatMap((s) => s.code));
  return d.sides.flatMap((s) => s.code).filter((p) => !(p.node && gap.about.includes(p.node.id)) && !run.some((c) => sameCode(c, p.ref))).map((p) => p.ref);
}
function gapProblems(g, gap) {
  const out = [];
  const err = (message) => out.push({ level: "error", message });
  const warn = (message) => out.push({ level: "warning", message });
  const { options, answer } = gap;
  if (options.length === 1)
    err("One option is nothing to decide. Give both sides, or take `options` off and ask it as a plain question.");
  if (options.length && isWhy(gap))
    err("A question has `options` to pick from or a `guess` at why to agree with, not both.");
  options.forEach((o, i) => {
    const where2 = `Option ${i + 1}`;
    if (!o.says.trim())
      err(`${where2} needs \`says\`: the answer in a few words.`);
    for (const c of o.code)
      if (!CODE_REF2.test(c))
        err(`${where2}: \`code\` is a list like [code:shop/src/Cart.cs#AddLine].`);
    for (const s of o.said_by)
      if (!s.trim() || /@/.test(s) && !/@\d{4}-\d{2}-\d{2}$/.test(s))
        err(`${where2}: \`said_by\` is a person, with the day when you know it (rosa@2026-10-14), or a document (doc:\u2026).`);
  });
  const says = options.map((o) => o.says.trim().toLowerCase());
  if (new Set(says).size !== says.length)
    err("Two options say the same thing, so nobody can tell them apart.");
  if (options.length && !options.some((o) => o.code.length))
    err("No option names the `code` that does it. When no code is involved, ask it as a plain question.");
  if (gap.about.some((x) => g.byId.get(x)?.type === "rule") && options.filter((o) => o.rule === void 0).length > 1) {
    err("Only one option can be what the rule says now. Give the others `rule`: what the rule would say if they were picked.");
  }
  for (const c of reachable(g, gap)) {
    err(`No step on the map runs ${c}. Check that people can still get to it, and that nothing stops the case before it does: a button that is hidden or greyed out, a check in the page, a constraint in the database. If they can, read the step that runs it. If they can't, there is nothing to decide.`);
  }
  if (gap.status === "answered" && options.length && !answer?.option)
    err("It is answered, so it needs `answer.option`: which one was picked, counting from 1.");
  if (gap.status === "answered" && isWhy(gap) && !answer?.says)
    err("It is answered, so it needs `answer.says`: the reason.");
  if (answer) {
    if (gap.status !== "answered")
      err("It has an answer, so its `status` is answered.");
    if (!DAY2.test(answer.on))
      err("`answer` needs `on`: the day it was answered, like 2026-12-24.");
    if (!answer.by && !answer.code.length)
      err("`answer` needs `by`: who answered. When reading the code answered it, give `code` instead.");
    if (answer.option != null && !options[answer.option - 1])
      err(`\`answer.option\` is ${answer.option}, and there are ${options.length} options.`);
    if (answer.option == null && !answer.says?.trim())
      err("`answer` needs `says`, or `option` when it was one of the options.");
    if (answer.code.length && options.length)
      warn("Reading the code can't settle which side is right. Take `answer` off and leave it for a person.");
  }
  return out;
}

// dist/src/validate.js
var SLUG2 = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var DAY3 = /^\d{4}-\d{2}-\d{2}$/;
function validate(repo) {
  const problems = [...repo.problems];
  const err = (file, id, message) => problems.push({ level: "error", file, id, message });
  const warn = (file, id, message) => problems.push({ level: "warning", file, id, message });
  const types = new Map(repo.config.types.map((t) => [t.id, t]));
  const linkTypes = new Map(repo.config.links.map((l) => [l.id, l]));
  const seen = /* @__PURE__ */ new Map();
  const byId = new Map(repo.nodes.map((n) => [n.id, n]));
  const merged = mergedInto(repo);
  const missing = (to) => merged.has(to) ? `"${to}", which was merged into ${merged.get(to)}. Point it there instead` : `"${to}", which does not exist`;
  for (const n of repo.nodes) {
    const { file, id } = n;
    if (seen.has(id))
      err(file, id, `Duplicate id; also in ${seen.get(id)}.`);
    else
      seen.set(id, file);
    const def = types.get(n.type);
    if (!def) {
      err(file, id, `Unknown type "${n.type}". Known types: ${[...types.keys()].join(", ")}.`);
      continue;
    }
    const [prefix, slug] = id.split(":");
    if (prefix !== n.type || !slug || !SLUG2.test(slug)) {
      err(file, id, `Ids look like "${n.type}:lower-case-words"; got "${id}".`);
    } else {
      const base = file.split("/").pop().replace(/\.ya?ml$/i, "");
      if (base !== slug)
        err(file, id, `File name should be ${slug}.yaml to match the id.`);
    }
    if (!n.title.trim())
      err(file, id, "Missing `title`.");
    for (const f of def.required) {
      const v = n.fields[f];
      if (v == null || typeof v === "string" && !v.trim())
        err(file, id, `A ${def.label.toLowerCase()} needs \`${f}\`.`);
    }
    if (!STATUSES.includes(n.status))
      err(file, id, `Status must be one of ${STATUSES.join(", ")}; got "${n.status}".`);
    if (n.fields.paths != null && !Array.isArray(n.fields.paths))
      err(file, id, "`paths` must be a list of globs.");
    for (const m of callFieldProblems(n))
      err(file, id, m);
    const typeOf = (x) => byId.get(x)?.type;
    for (const p of stepProblems(n, typeOf))
      problems.push({ ...p, file, id });
    if (n.reading) {
      const read2 = n.reading.file;
      for (const p of stepProblems(n, typeOf, true))
        problems.push({ ...p, file: read2, id });
      for (const l of readingLeaks(n.reading))
        err(read2, id, leakMessage(l));
      if (read2.split("/").pop().replace(/\.ya?ml$/i, "") !== id.split(":")[1])
        warn(read2, id, `Name this file ${id.split(":")[1]}.yaml, after the use case, so the next reading replaces it.`);
    }
    for (const l of nodeLeaks(n))
      err(file, id, leakMessage(l));
    for (const f of ["os", "platform", "engine"]) {
      if (hasVersion(n.fields[f]))
        warn(file, id, `\`${f}\` gives a version, which tells an attacker what to try. The product's name is enough ("Windows", "PostgreSQL").`);
    }
    for (const f of SERVER_FIELDS) {
      const v = n.fields[f];
      if (v == null)
        continue;
      if (n.type !== "server")
        err(file, id, `Only servers have \`${f}\`.`);
      else if (f === "platform" ? !(typeof v === "string" || Array.isArray(v) && v.every((x) => typeof x === "string")) : typeof v !== "string")
        err(file, id, f === "platform" ? "`platform` is a line of text or a list, like [IIS 10, .NET Framework 4.8]." : `\`${f}\` is one line of text.`);
    }
    if (n.fields.library != null) {
      if (n.type !== "implementation")
        err(file, id, "Only code has `library`.");
      else if (typeof n.fields.library !== "boolean")
        err(file, id, "`library` is true or false: true for code that runs only inside what builds it in, like an include file or a class library.");
    }
    for (const f of DATABASE_FIELDS) {
      const v = n.fields[f];
      if (v == null)
        continue;
      if (n.type !== "database")
        err(file, id, `Only databases have \`${f}\`.`);
      else if (typeof v !== "string")
        err(file, id, `\`${f}\` is one line of text.`);
    }
    const r = n.review;
    const overridden = n.status === "confirmed" && !!r.bypass?.trim() && !!r.stamp;
    if (n.status === "confirmed") {
      if (!r.author)
        err(file, id, "Confirmed knowledge needs `review.author`.");
      if (repo.config.review.require_source && !r.sources?.length && !overridden)
        err(file, id, "Confirmed knowledge needs at least one `review.sources` entry.");
      const others = (r.reviewed_by ?? []).filter((p) => p && p !== r.author);
      if (repo.config.review.require_reviewer && !others.length && !r.bypass?.trim()) {
        err(file, id, "Confirmed knowledge needs a reviewer other than the author, or `review.bypass` with the reason one person's word is enough.");
      }
    }
    if (r.stamp) {
      if (!r.stamp.by)
        err(file, id, "`review.stamp` needs `by`: who made the call.");
      if (!DAY3.test(r.stamp.on))
        err(file, id, "`review.stamp` needs `on`: the day of the call, like 2026-11-25.");
      if (n.status === "confirmed" && !r.bypass?.trim())
        err(file, id, "A stamp on confirmed knowledge is an override, so it needs `review.bypass` with the reason.");
      if (n.status === "confirmed" && r.stamp.by && r.author !== r.stamp.by)
        err(file, id, `Overridden by ${r.stamp.by}, so ${r.stamp.by} is its author now.`);
      if (n.status === "proposed")
        err(file, id, "A stamp records an override or a rejection; this is neither. Take `review.stamp` off.");
    }
    if (r.author && r.reviewed_by?.includes(r.author))
      err(file, id, `The author (${r.author}) cannot also be a reviewer.`);
    if (r.verified_at && !VERIFIED_AT.test(r.verified_at))
      warn(file, id, `\`review.verified_at\` is the day the code was read, with the commit that was read after an @: 2026-12-20@3f2a9c1. Got "${r.verified_at}", which \`orbit drift\` can't use as it is.`);
    if (r.evidence != null) {
      if (r.evidence !== "inferred")
        err(file, id, `On a node, \`review.evidence\` is only \`inferred\`: leave it out when a person stated the claim. Got "${r.evidence}".`);
      else {
        if (n.status === "confirmed" || n.status === "stale")
          err(file, id, "Inferred knowledge can't be confirmed as it is. Someone who knows says it in their own words first (an interview, or an override); then take `review.evidence: inferred` off.");
        if (!r.sources?.length)
          err(file, id, "Inferred knowledge needs `review.sources`: the code or documents it was read from, so a person can check the reading.");
        else if (n.type === "objective" && !r.sources.some((s) => s.startsWith("doc:")))
          err(file, id, "An objective can't be read out of code: code says what the system does, not what the business wants. Cite the document it was inferred from, or ask someone.");
        if (r.sources?.some(isSpoken))
          warn(file, id, "A person said this (an interview or session source), so it isn't inferred any more. Take `review.evidence: inferred` off.");
      }
    }
    if (n.status === "contradicted" && !n.fields.note && !n.fields.notes)
      err(file, id, "Known-false knowledge needs `notes` saying why it is wrong.");
    if (n.fields.replaces != null && !Array.isArray(n.fields.replaces))
      err(file, id, "`replaces` must be a list of the ids merged into this node.");
    for (const r2 of replacesOf(n)) {
      if (!r2.id)
        err(file, id, "Each `replaces` entry needs the `id` that was merged in.");
      else if (byId.has(r2.id))
        err(file, id, `Replaces ${r2.id}, but that node still exists. Delete its file, or take it off \`replaces\` if they are not the same.`);
      else if (r2.id.split(":")[0] !== n.type)
        err(file, id, `Replaces ${r2.id}, which is not a ${n.type}. Only things of the same type can be the same thing.`);
      else if (merged.get(r2.id) !== id)
        err(file, id, `${r2.id} is listed as replaced by more than one node (${id} and ${merged.get(r2.id)}).`);
    }
    if (n.fields.distinct_from != null && !Array.isArray(n.fields.distinct_from))
      err(file, id, "`distinct_from` must be a list.");
    for (const d of distinctOf(n)) {
      if (!d.id)
        err(file, id, "Each `distinct_from` entry needs the `id` it differs from.");
      else if (d.id === id)
        err(file, id, "A node cannot be distinct from itself.");
      else if (!byId.has(d.id))
        err(file, id, `distinct_from names ${missing(d.id)}.`);
      if (d.id && !d.reason?.trim())
        err(file, id, `distinct_from ${d.id} needs a \`reason\`: how the person who answered said they differ.`);
    }
    for (const [i, l] of n.links.entries()) {
      const where2 = `links[${i}]`;
      const lt = linkTypes.get(l.type);
      if (!lt) {
        err(file, id, `${where2}: unknown link type "${l.type}". Known: ${[...linkTypes.keys()].join(", ")}.`);
        continue;
      }
      const target = byId.get(l.to);
      if (!target) {
        err(file, id, `${where2}: links to ${missing(l.to)}.`);
        continue;
      }
      if (l.to === id)
        err(file, id, `${where2}: a node cannot link to itself.`);
      if (lt.from.length && !lt.from.includes(n.type))
        err(file, id, `${where2}: a ${n.type} cannot "${l.type}"; only ${lt.from.join(", ")} can.`);
      if (lt.to.length && !lt.to.includes(target.type))
        err(file, id, `${where2}: "${l.type}" must point at ${lt.to.join(" or ")}, not ${target.type}.`);
      if (!STATUSES.includes(l.status))
        err(file, id, `${where2}: status must be one of ${STATUSES.join(", ")}.`);
      if (l.stamp && (!l.stamp.by || !DAY3.test(l.stamp.on)))
        err(file, id, `${where2}: a stamp needs \`by\` and \`on\` (the day, like 2026-11-25).`);
      if (l.stamp && l.status !== "confirmed" && l.status !== "contradicted")
        err(file, id, `${where2}: a stamp records who confirmed or rejected a link; this one is neither.`);
      if (l.status === "contradicted" && !l.note?.trim())
        err(file, id, `${where2}: a known-false link needs a \`note\` saying why.`);
      if (l.evidence && !EVIDENCE.includes(l.evidence))
        err(file, id, `${where2}: evidence must be one of ${EVIDENCE.join(", ")}.`);
      if (l.at && n.type !== "implementation")
        err(file, id, `${where2}: only a link from code has \`at\`, the files it is true of.`);
      else if (l.at) {
        const globs = fieldList(n, "paths");
        for (const a of l.at.filter((x) => !globs.length || !matchesAny(x.split("#")[0], globs)))
          err(file, id, globs.length ? `${where2}: \`at\` names ${a}, which isn't in this code's \`paths\`. Write it from the top of the repo, like orders/standing.asp.` : `${where2}: \`at\` names files, and this code has no \`paths\` yet. Add those first.`);
      }
      if (l.status === "confirmed" && n.status !== "confirmed" && n.status !== "stale") {
        err(file, id, `${where2}: a link can only be confirmed on a node whose own review is recorded; confirm the node first.`);
      }
    }
  }
  const unread = /* @__PURE__ */ new Map();
  for (const u of repo.unread)
    unread.set(`${u.type} ${u.path}`, [...unread.get(`${u.type} ${u.path}`) ?? [], u]);
  for (const [first2, ...rest] of unread.values())
    (first2.holdsBack ? err : warn)(first2.file, first2.id, unreadMessage(first2, new Set(rest.map((u) => u.file).filter((f) => f !== first2.file)).size));
  const g = new Graph(repo);
  for (const loop of loops(g)) {
    const [first2] = loop;
    err(first2.file, first2.id, `Comes after itself: ${[...loop, first2].map((n) => n.title).join(" after ")}. One of these \`comes_after\` links is wrong; it goes from the later use case to the one it starts from.`);
  }
  const named2 = new Set(conceptsNamed(g, g.nodes).map((c) => c.id));
  for (const n of g.nodes) {
    const outs = n.links.filter((l) => l.status !== "contradicted");
    const ins = g.edgesOf(n.id).filter((e) => e.to === n.id && e.status !== "contradicted");
    if (n.type === "rule" && !outs.some((l) => l.type === "constrains"))
      warn(n.file, n.id, "This rule constrains no use case yet.");
    if (n.type === "rule" && n.review.evidence !== "inferred" && !outs.some((l) => l.type === "about"))
      warn(n.file, n.id, "This rule is not about any concept yet.");
    if (n.type === "concept" && !ins.some((e) => ["about", "implements", "reads", "writes"].includes(e.type)) && !g.edgesOf(n.id).some((e) => e.type === "relates_to") && !named2.has(n.id)) {
      warn(n.file, n.id, "No rule or code links to this concept, and nothing on the map uses its name.");
    }
    if (n.type === "implementation" && !n.fields.paths)
      warn(n.file, n.id, "Code without `paths` cannot be matched by `orbit affected`.");
    if (n.fields.library === true && outs.some((l) => l.type === "runs_on"))
      warn(n.file, n.id, "A library runs inside the code that builds it in, so it has no server of its own. Link the server to that code instead.");
    if (n.type === "use_case" && !outs.some((l) => l.type === "serves" || l.type === "refines"))
      warn(n.file, n.id, "This use case serves no persona.");
    if (n.type === "app" && !ins.some((e) => e.type === "happens_in"))
      warn(n.file, n.id, "Nobody is recorded using this app. Link a use case to it with `happens_in`.");
    if (n.type === "server" && !ins.some((e) => e.type === "runs_on"))
      warn(n.file, n.id, "Nothing is recorded running on this server. Link an app or code to it with `runs_on`.");
    if (n.type === "database" && !ins.some((e) => e.type === "uses"))
      warn(n.file, n.id, "Nothing is recorded using this database. Link an app or code to it with `uses`.");
    if (NEEDS_SOURCE.has(n.type) && n.status === "proposed" && !n.review.sources?.length) {
      warn(n.file, n.id, "Nothing says where this came from. Add a `review.sources` entry: the interview, or the document with its web address or path.");
    }
  }
  for (const gap of repo.gaps) {
    for (const l of gapLeaks(gap))
      err(gap.file, gap.id, leakMessage(l));
    if (gap.status === "open" && !gapCategory(g, gap)) {
      warn(gap.file, gap.id, "Nothing says who can answer this. Add `category: business` (how people work) or `category: technical` (how it is built and where it runs).");
    }
    for (const a of gap.about)
      if (!byId.has(a))
        err(gap.file, gap.id, `Gap is about ${missing(a)}.`);
    if (gap.kind === "report") {
      if (!gap.found?.trim())
        err(gap.file, gap.id, "A report needs `found`: what was actually seen, in plain words.");
      if (!gap.about.length)
        err(gap.file, gap.id, "A report needs `about`: the node that doesn't match.");
      if (!gap.sources.length)
        err(gap.file, gap.id, "A report needs `sources`: where it was seen (`session:\u2026`, `code:\u2026`, `doc:\u2026`).");
    }
    for (const p of gapProblems(g, gap))
      problems.push({ ...p, file: gap.file, id: gap.id });
  }
  return problems;
}
var hasErrors = (ps) => ps.some((p) => p.level === "error");

// dist/src/why.js
var linkTrust = (g, e) => e.status === "contradicted" ? "known-false" : e.status === "stale" ? "needs-recheck" : isRead(g.byId.get(e.from)?.type) ? "read" : e.status === "confirmed" ? "reviewed" : "unreviewed";

// dist/src/system.js
var ROW = { persona: "people", use_case: "use_cases", app: "apps", server: "hosting", database: "hosting", integration: "hosting" };
var rank2 = (t) => TRUST_ORDER.indexOf(t);
var weakest = (...ts) => ts.reduce((a, b) => rank2(b) < rank2(a) ? b : a, "reviewed");
var live4 = (e) => e.status !== "contradicted";
var rowOf = (g, shared2, id) => shared2.has(id) ? "shared" : ROW[g.byId.get(id)?.type ?? ""];
function systemView(g, shared2 = sharedIds(g)) {
  const nodes = g.nodes.filter((n) => (ROW[n.type] || shared2.has(n.id)) && n.status !== "contradicted").map((n) => ({ id: n.id, row: rowOf(g, shared2, n.id) }));
  const shown = new Set(nodes.map((n) => n.id));
  const out = /* @__PURE__ */ new Map();
  const add = (l) => {
    if (!shown.has(l.a) || !shown.has(l.b) || l.a === l.b)
      return;
    const key2 = `${l.a}|${l.b}|${l.kind}`;
    const had = out.get(key2);
    if (!had || rank2(l.trust) > rank2(had.trust))
      out.set(key2, l);
  };
  const edges = (type) => g.edges.filter((e) => e.type === type);
  for (const e of edges("serves"))
    add({ a: e.to, b: e.from, kind: "uses", trust: linkTrust(g, e) });
  for (const e of edges("happens_in"))
    add({ a: e.from, b: e.to, kind: "in", trust: linkTrust(g, e) });
  for (const e of edges("runs_on"))
    if (["app", "database"].includes(g.byId.get(e.from)?.type ?? ""))
      add({ a: e.from, b: e.to, kind: "runs_on", trust: linkTrust(g, e) });
  for (const e of edges("uses"))
    if (g.byId.get(e.from)?.type === "app")
      add({ a: e.from, b: e.to, kind: "data", trust: linkTrust(g, e) });
  const appOf = /* @__PURE__ */ new Map();
  for (const e of edges("part_of"))
    if (live4(e))
      appOf.set(e.from, [...appOf.get(e.from) ?? [], e]);
  const step = (e) => weakest(linkTrust(g, e), g.trust(e.from));
  const starts = [];
  for (const [code, parts] of appOf)
    for (const p of parts)
      if (!shared2.has(code))
        starts.push({ code, owner: p.to, base: weakest(linkTrust(g, p), g.trust(code)), via: [code] });
  for (const id of shared2) {
    starts.push({ code: id, owner: id, base: g.trust(id), via: [] });
    for (const p of appOf.get(id) ?? [])
      add({ a: p.to, b: id, kind: "builds_in", trust: step(p) });
  }
  for (const { code, owner, base, via } of starts) {
    const v = (xs) => xs.length ? { via: xs } : {};
    for (const r of edges("runs_on"))
      if (r.from === code && live4(r))
        add({ a: owner, b: r.to, kind: "runs_on", trust: weakest(base, linkTrust(g, r)), ...v(via) });
    for (const u of edges("uses"))
      if (u.from === code && live4(u))
        add({ a: owner, b: u.to, kind: "data", trust: weakest(base, linkTrust(g, u)), ...v(via) });
    const seen = /* @__PURE__ */ new Set([code]);
    let frontier = [{ id: code, trust: base, via }];
    while (frontier.length) {
      const next = [];
      for (const f of frontier)
        for (const d of edges("depends_on")) {
          if (d.from !== f.id || !live4(d) || seen.has(d.to))
            continue;
          seen.add(d.to);
          const target = g.byId.get(d.to);
          if (!target)
            continue;
          const t = weakest(f.trust, linkTrust(g, d));
          if (target.type === "integration")
            add({ a: owner, b: target.id, kind: "calls", trust: t, ...v(f.via) });
          else if (shared2.has(target.id))
            add({ a: owner, b: target.id, kind: "builds_in", trust: weakest(t, g.trust(target.id)), ...v(f.via) });
          else if (appOf.has(target.id) && !isLibrary(target))
            for (const q of appOf.get(target.id))
              add({ a: owner, b: q.to, kind: "calls", trust: weakest(t, step(q)), via: [...f.via, target.id] });
          else
            next.push({ id: target.id, trust: weakest(t, g.trust(target.id)), via: [...f.via, target.id] });
        }
      frontier = next;
    }
  }
  return { nodes: nodes.map((n) => n.row === "apps" ? { ...n, ...homeOf(g, n.id) } : n), links: [...out.values()] };
}
function homeOf(g, app) {
  const count = /* @__PURE__ */ new Map();
  const bump = (server) => count.set(server, (count.get(server) ?? 0) + 1);
  for (const e of g.edges) {
    if (!live4(e))
      continue;
    if (e.type === "runs_on" && e.from === app)
      bump(e.to);
    if (e.type === "part_of" && e.to === app) {
      for (const r of g.edges)
        if (r.type === "runs_on" && r.from === e.from && live4(r))
          bump(r.to);
    }
  }
  const title = (id) => g.byId.get(id)?.title ?? id;
  const best = [...count].filter(([id]) => g.byId.get(id)?.status !== "contradicted").sort((a, b) => b[1] - a[1] || title(a[0]).localeCompare(title(b[0])))[0];
  return best ? { home: best[0] } : {};
}
function impact(g, start, shared2) {
  const hit = /* @__PURE__ */ new Map();
  const s = g.byId.get(start);
  if (!s)
    return hit;
  hit.set(start, { id: start, trust: "reviewed", whole: s.type === "app" });
  const down = (id) => hit.get(id)?.whole || hit.has(id) && g.byId.get(id)?.type !== "app";
  const propose = (id, trust, whole2 = false) => {
    const had = hit.get(id);
    if (had && rank2(had.trust) >= rank2(trust) && (had.whole || !whole2))
      return false;
    hit.set(id, { id, trust: had ? rank2(trust) > rank2(had.trust) ? trust : had.trust : trust, whole: whole2 || had?.whole });
    return true;
  };
  const edges = g.edges.filter(live4);
  for (let changed = true; changed; ) {
    changed = false;
    for (const e of edges) {
      const from2 = g.byId.get(e.from), to = g.byId.get(e.to);
      if (!from2 || !to)
        continue;
      const via = (id) => weakest(hit.get(id).trust, linkTrust(g, e));
      let ok = false;
      if (e.type === "runs_on" && hit.has(e.to))
        ok = propose(e.from, weakest(via(e.to), g.trust(e.from)), from2.type === "app");
      else if (e.type === "part_of" && down(e.to) && !isLibrary(from2))
        ok = propose(e.from, weakest(via(e.to), g.trust(e.from)));
      else if (e.type === "part_of" && hit.has(e.from))
        ok = propose(e.to, weakest(via(e.from), g.trust(e.to)));
      else if (e.type === "depends_on" && hit.has(e.to) && down(e.to))
        ok = propose(e.from, weakest(via(e.to), g.trust(e.from)));
      else if (e.type === "uses" && hit.has(e.to) && down(e.to))
        ok = propose(e.from, weakest(via(e.to), g.trust(e.from)), from2.type === "app");
      else if (e.type === "realizes" && hit.has(e.from))
        ok = propose(e.to, weakest(via(e.from), g.trust(e.to)));
      else if (e.type === "happens_in" && down(e.to))
        ok = propose(e.from, weakest(via(e.to), g.trust(e.from)));
      else if (e.type === "serves" && hit.has(e.from))
        ok = propose(e.to, weakest(via(e.from), g.trust(e.to)));
      changed ||= ok;
    }
  }
  hit.delete(start);
  const out = /* @__PURE__ */ new Map();
  for (const [id, r] of hit) {
    const n = g.byId.get(id);
    if (!rowOf(g, shared2, id))
      continue;
    out.set(id, { id, trust: r.trust, ...n.type === "app" && !r.whole ? { partly: true } : {} });
  }
  return out;
}
var ROWS = ["people", "use_cases", "apps", "shared", "hosting"];
function callDistances(view, start, ids, forward) {
  const dist = /* @__PURE__ */ new Map([[start, 0]]);
  const deque = [start];
  while (deque.length) {
    const at = deque.shift();
    for (const l of view.links) {
      if (l.trust === "known-false")
        continue;
      const [from2, to] = forward ? [l.a, l.b] : [l.b, l.a];
      if (from2 !== at || !ids.has(to))
        continue;
      const d = dist.get(at) + (l.kind === "calls" ? 1 : 0);
      if (d < (dist.get(to) ?? Infinity)) {
        dist.set(to, d);
        l.kind === "calls" ? deque.push(to) : deque.unshift(to);
      }
    }
  }
  const far = Math.max(0, ...[...dist.values()]) + 1;
  for (const id of ids)
    if (!dist.has(id))
      dist.set(id, far);
  dist.delete(start);
  return dist;
}
function blastAll(g, given) {
  const shared2 = sharedIds(g);
  const view = given ?? systemView(g, shared2);
  const hits = new Map(view.nodes.map((n) => [n.id, impact(g, n.id, shared2)]));
  const affected2 = /* @__PURE__ */ new Map();
  for (const [src, m] of hits) {
    const d = callDistances(view, src, new Set(m.keys()), false);
    affected2.set(src, [...m.values()].map((r) => ({ ...r, calls: d.get(r.id) })));
  }
  const reliedOn = new Map(view.nodes.map((n) => [n.id, []]));
  for (const [src, rs] of affected2)
    for (const r of rs)
      reliedOn.get(r.id)?.push({ id: src, trust: r.trust });
  const relies = /* @__PURE__ */ new Map();
  for (const [id, rs] of reliedOn) {
    const d = callDistances(view, id, new Set(rs.map((r) => r.id)), true);
    relies.set(id, rs.map((r) => ({ ...r, calls: d.get(r.id) })));
  }
  const order = (xs) => xs.sort((a, b) => ROWS.indexOf(rowOf(g, shared2, a.id)) - ROWS.indexOf(rowOf(g, shared2, b.id)) || g.byId.get(a.id).title.localeCompare(g.byId.get(b.id).title));
  return new Map(view.nodes.map((n) => [n.id, { affected: order(affected2.get(n.id)), reliesOn: order(relies.get(n.id)) }]));
}
function blast(g, id) {
  return blastAll(g).get(id) ?? { affected: [], reliesOn: [] };
}
function blastText(g, id) {
  const n = g.byId.get(id);
  if (!n)
    return `No node "${id}".`;
  if (!rowOf(g, sharedIds(g), id))
    return isLibrary(n) ? `${n.title} is built into only one app, so it isn't shared code. \`orbit affected\` gives the reach of a change to it.` : `${n.title} is not in the system view. Pick a persona, use case, app, shared code, server, database or third party.`;
  const b = blast(g, id);
  const breaks = rowOf(g, sharedIds(g), id) === "shared";
  const line2 = (r) => `    ${g.byId.get(r.id).title}${r.partly ? " (partly: some of its code needs it)" : ""}  [${TRUST_WORDS[r.trust]}]`;
  const tiers = (rs) => ["Direct", "One call away", "Further"].flatMap((label2, i) => {
    const here = rs.filter((r) => Math.min(2, r.calls) === i);
    return here.length ? [`  ${label2}:`, ...here.map(line2)] : [];
  });
  const out = [n.title, ""];
  out.push(b.affected.length ? breaks ? "Affected if it breaks:" : "Affected if it goes down:" : "Nothing recorded needs it.", ...tiers(b.affected));
  if (b.affected.length)
    out.push("");
  out.push(b.reliesOn.length ? "Relies on:" : "It relies on nothing recorded.", ...tiers(b.reliesOn));
  return out.join("\n");
}
var SHOW_KEYS = ["use_cases", "apps", "servers", "calls", "databases", "shared"];
var SHOW_DEFAULT = { app: ["servers", "calls", "shared"] };
var KIND_TYPE = { use_cases: "use_case", apps: "app", servers: "server", databases: "database", shared: "implementation" };
function picksAll(g, view) {
  const links2 = view.links.filter((l) => l.trust !== "known-false");
  const outs = /* @__PURE__ */ new Map(), ins = /* @__PURE__ */ new Map();
  for (const l of links2) {
    outs.set(l.a, [...outs.get(l.a) ?? [], l]);
    ins.set(l.b, [...ins.get(l.b) ?? [], l]);
  }
  const outOf = (id, kind) => (outs.get(id) ?? []).filter((l) => l.kind === kind).map((l) => l.b);
  const intoOf = (id, kind) => (ins.get(id) ?? []).filter((l) => l.kind === kind).map((l) => l.a);
  const typeOf = (id) => g.byId.get(id)?.type;
  const isType = (t) => (id) => typeOf(id) === t;
  const builtIn = (from2) => {
    const out2 = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Set([from2]);
    let frontier = [[from2, []]];
    while (frontier.length) {
      const next = [];
      for (const [at, via] of frontier)
        for (const c of outOf(at, "builds_in"))
          if (!seen.has(c)) {
            seen.add(c);
            out2.set(c, via);
            next.push([c, [...via, c]]);
          }
      frontier = next;
    }
    return out2;
  };
  const buildersOf = (code) => {
    const apps = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set([code]);
    let frontier = [code];
    while (frontier.length) {
      const next = [];
      for (const at of frontier)
        for (const x of intoOf(at, "builds_in")) {
          if (seen.has(x))
            continue;
          seen.add(x);
          isType("app")(x) ? apps.add(x) : next.push(x);
        }
      frontier = next;
    }
    return [...apps];
  };
  const footprint = (id) => {
    const base = /* @__PURE__ */ new Set(), context = /* @__PURE__ */ new Set();
    let apps = [];
    switch (typeOf(id)) {
      case "persona": {
        const ucs = outOf(id, "uses");
        ucs.forEach((u) => base.add(u));
        apps = [...new Set(ucs.flatMap((u) => outOf(u, "in")))];
        apps.forEach((a) => context.add(a));
        break;
      }
      case "use_case":
        [...outOf(id, "in"), ...intoOf(id, "uses")].forEach((x) => base.add(x));
        apps = outOf(id, "in");
        break;
      case "app":
        apps = [id];
        break;
      case "server":
        intoOf(id, "runs_on").forEach((x) => base.add(x));
        apps = intoOf(id, "runs_on").filter(isType("app"));
        break;
      case "database": {
        const users = intoOf(id, "data");
        [...users, ...outOf(id, "runs_on")].forEach((x) => base.add(x));
        for (const c of users.filter(isType("implementation")))
          for (const a of buildersOf(c)) {
            base.add(a);
            (builtIn(a).get(c) ?? []).forEach((x) => base.add(x));
          }
        apps = [...base].filter(isType("app"));
        break;
      }
      case "implementation":
        [...intoOf(id, "builds_in"), ...outOf(id, "builds_in"), ...outOf(id, "calls"), ...outOf(id, "data")].forEach((x) => base.add(x));
        apps = buildersOf(id);
        apps.forEach((a) => base.add(a));
        break;
      case "integration": {
        const callers = intoOf(id, "calls");
        callers.forEach((x) => base.add(x));
        apps = [.../* @__PURE__ */ new Set([...callers.filter(isType("app")), ...callers.filter(isType("implementation")).flatMap(buildersOf)])];
        apps.forEach((a) => base.add(a));
        break;
      }
    }
    return { base, context, apps };
  };
  const further = (apps) => {
    const add = Object.fromEntries(SHOW_KEYS.map((k) => [k, /* @__PURE__ */ new Set()]));
    const via = Object.fromEntries(SHOW_KEYS.map((k) => [k, /* @__PURE__ */ new Set()]));
    for (const a of apps) {
      add.apps.add(a);
      for (const u of intoOf(a, "in"))
        add.use_cases.add(u);
      for (const sv of outOf(a, "runs_on"))
        add.servers.add(sv);
      for (const c of [...outOf(a, "calls"), ...intoOf(a, "calls")])
        add.calls.add(c);
      for (const d of outOf(a, "data"))
        add.databases.add(d);
      for (const [c, through] of builtIn(a)) {
        add.shared.add(c);
        through.forEach((x) => via.shared.add(x));
        for (const d of outOf(c, "data")) {
          add.databases.add(d);
          [...through, c].forEach((x) => via.databases.add(x));
        }
        for (const t of outOf(c, "calls")) {
          add.calls.add(t);
          [...through, c].forEach((x) => via.calls.add(x));
        }
      }
    }
    return { add, via };
  };
  const out = /* @__PURE__ */ new Map();
  for (const n of view.nodes) {
    const id = n.id;
    const { base, context, apps } = footprint(id);
    const { add, via } = further(apps);
    const t = typeOf(id);
    const has = (k) => [...base].some((x) => typeOf(x) === KIND_TYPE[k]);
    const options = SHOW_KEYS.map((key2) => {
      const fixed = t === "persona" && key2 === "use_cases";
      const enabled = !fixed && [...add[key2]].some((x) => x !== id && !base.has(x));
      return { key: key2, enabled, always: !enabled && (fixed || t === KIND_TYPE[key2] || has(key2)) };
    });
    const offered = (k) => options.find((o) => o.key === k).enabled;
    const keep = (m) => Object.fromEntries(SHOW_KEYS.filter((k) => offered(k) && m[k].size).map((k) => [k, [...m[k]]]));
    out.set(id, { base: [...base], context: [...context], add: keep(add), via: keep(via), options });
  }
  return out;
}

// dist/src/answer.js
var import_yaml3 = __toESM(require_dist(), 1);
import { existsSync as existsSync3, mkdirSync, readFileSync as readFileSync3, writeFileSync as writeFileSync2 } from "node:fs";
import { dirname, join as join3 } from "node:path";
var AnswerError = class extends Error {
};
var FORMAT2 = { lineWidth: 0, flowCollectionPadding: false };
var DAY4 = /^\d{4}-\d{2}-\d{2}$/;
var tail = (id) => id.slice(id.indexOf(":") + 1);
var plain3 = (s) => s.toLowerCase().replace(/[“”"'‘’.]/g, "").replace(/\s+/g, " ").trim();
var sentence = (s) => /[.!?]$/.test(s) ? s : `${s}.`;
var titleOf = (says) => {
  const line2 = says.split(/(?<=[.!?])\s/)[0].replace(/[.]$/, "");
  return line2.length <= 80 ? line2 : line2.slice(0, 80).replace(/[,;:]?\s+\S*$/, "");
};
var questionOf = (repo, id) => {
  const g = repo.gaps.find((x) => x.id === id) ?? repo.gaps.find((x) => tail(x.id) === tail(id));
  if (!g)
    throw new AnswerError(`There is no question "${id}". \`orbit gaps\` lists them.`);
  return g;
};
function setRule(doc, says, given, source) {
  doc.set("title", titleOf(says));
  doc.set("statement", sentence(says));
  doc.set("status", "proposed");
  if (given.why)
    doc.set("rationale", sentence(given.why));
  doc.setIn(["review", "author"], given.by);
  for (const k of ["reviewed_by", "bypass", "stamp", "evidence"])
    doc.deleteIn(["review", k]);
  doc.setIn(["review", "sources"], doc.createNode([source]));
}
function applyAnswer(repo, read2, id, given) {
  const gap = questionOf(repo, id);
  const by = given.by.trim(), says = given.says?.trim(), why = given.why?.trim();
  if (!by)
    throw new AnswerError("Say who answered: --by <name>.");
  if (!DAY4.test(given.on))
    throw new AnswerError(`The day must look like 2026-12-24; got "${given.on}".`);
  if ([given.option != null, !!given.yes, !!says].filter(Boolean).length !== 1) {
    throw new AnswerError(gap.options.length ? "Give --option <n> to pick a side, or --says with what should happen instead." : gap.guess ? "Give --yes to agree with the guess, or --says with the reason in their own words." : "Give --says with the answer.");
  }
  if (given.option != null && !gap.options[given.option - 1])
    throw new AnswerError(gap.options.length ? `${gap.id} has ${gap.options.length} options; there is no option ${given.option}.` : `${gap.id} has no options to pick from. Give --says with the answer.`);
  if (given.yes && !gap.guess)
    throw new AnswerError(`${gap.id} has no guess to agree with.`);
  const files = /* @__PURE__ */ new Map(), notify = [];
  const doc = (0, import_yaml3.parseDocument)(read2(gap.file));
  let option = given.option, words2 = says;
  if (gap.options.length) {
    if (says) {
      const rule = gap.about.some((x) => x.startsWith("rule:")) || gap.options.some((o) => o.rule);
      doc.get("options", true).add(doc.createNode({ says: says.replace(/\.$/, ""), said_by: [`${by}@${given.on}`], ...rule ? { rule: sentence(says) } : {} }));
      option = gap.options.length + 1;
    }
    words2 = says ?? gap.options[option - 1].says;
  } else if (given.yes)
    words2 = gap.guess;
  const answer = doc.createNode({ ...gap.options.length ? { option } : { says: words2, ...given.yes ? { agreed: true } : {} }, ...why ? { why } : {}, by, on: given.on });
  doc.set("status", "answered");
  doc.set("answer", answer);
  if (gap.answer?.by && gap.answer.by !== by)
    notify.push(gap.answer.by);
  const lines = [`${gap.question} ${words2}`];
  const ruleSays = says && gap.options.length ? gap.options.some((o) => o.rule) || gap.about.some((x) => x.startsWith("rule:")) ? sentence(says) : void 0 : gap.options[(option ?? 0) - 1]?.rule;
  const source = `answer:${tail(gap.id)}@${given.on}`;
  if (ruleSays) {
    const had = gap.about.map((x) => repo.nodes.find((n) => n.id === x)).find((n) => n?.type === "rule");
    if (had) {
      const rule = (0, import_yaml3.parseDocument)(read2(had.file));
      setRule(rule, ruleSays, { ...given, by, why }, source);
      files.set(had.file, rule.toString(FORMAT2));
      lines.push(`Changed ${had.id}: ${ruleSays}`);
      const kept2 = ["rationale", "applies_when", "caveats"].filter((k) => had.fields[k] != null && !(k === "rationale" && why));
      if (kept2.length)
        lines.push(`Check that the rest of it still fits: ${kept2.join(", ")}.`);
      notify.push(...[had.review.author, ...had.review.reviewed_by ?? [], had.review.stamp?.by].filter((p) => !!p));
    } else {
      const slug = tail(gap.id), file = `nodes/rule/${slug}.yaml`;
      if (repo.nodes.some((n) => n.id === `rule:${slug}`))
        throw new AnswerError(`rule:${slug} is already on the map. Put it in \`about\` on ${gap.id}, so the answer changes that rule instead of making another.`);
      const uses2 = gap.about.filter((x) => x.startsWith("use_case:"));
      const node = {
        id: `rule:${slug}`,
        type: "rule",
        title: titleOf(ruleSays),
        status: "proposed",
        statement: sentence(ruleSays),
        ...why ? { rationale: sentence(why) } : {},
        review: { author: by, sources: [source] },
        ...uses2.length ? { links: uses2.map((to) => ({ to, type: "constrains", status: "proposed" })) } : {}
      };
      files.set(file, (0, import_yaml3.stringify)(node, FORMAT2));
      doc.setIn(["about"], doc.createNode([`rule:${slug}`, ...gap.about]));
      lines.push(`Added rule:${slug}: ${ruleSays}`);
    }
  }
  const options = doc.get("options", true);
  if ((0, import_yaml3.isSeq)(options) && ruleSays) {
    for (const o of options.items)
      if ((0, import_yaml3.isMap)(o) && o.get("rule") == null)
        keepOldWords(doc, o, repo, gap);
  }
  files.set(gap.file, doc.toString(FORMAT2));
  return {
    files,
    lines,
    message: `Answer ${tail(gap.id)}

${gap.question} ${words2}${why ? `
${why}` : ""}

${given.yes ? "Agreed-by" : "Answered-by"}: ${by}
`,
    notify: [...new Set(notify)].filter((p) => p !== by)
  };
}
function keepOldWords(doc, option, repo, gap) {
  const rule = gap.about.map((x) => repo.nodes.find((n) => n.id === x)).find((n) => n?.type === "rule");
  if (!rule)
    return;
  option.set("rule", field(rule, "statement") ?? rule.title);
  if (option.get("said_by") != null)
    return;
  const said = backersOf(rule).map((b) => b.doc ? void 0 : `${b.by}${b.on ? `@${b.on}` : ""}`).filter((x) => !!x);
  const docs = docOrigin(rule)?.refs ?? [];
  if (said.length || docs.length)
    option.set("said_by", doc.createNode(docs.length ? docs : said));
}
var nameFor = (repo, who) => {
  const handles = [...repo.nodes.flatMap((n) => [n.review.author, ...n.review.reviewed_by ?? [], typeof n.fields.owner === "string" ? n.fields.owner : void 0]), ...repo.gaps.flatMap((x) => [x.route_to, x.raised_by, x.answer?.by])];
  return handles.find((h) => h?.toLowerCase() === who.trim().toLowerCase()) ?? who.trim();
};
function applyRemark(repo, read2, r, by, on, taken) {
  const node = repo.nodes.find((n) => n.id === r.about);
  const words2 = (r.why ?? r.says ?? r.happens ?? "").trim();
  if (!node)
    throw new AnswerError(`"${r.about}" isn't on the map.`);
  if (!words2)
    throw new AnswerError(`Nothing is said about ${r.about}. Give \`says\`, \`happens\` or \`why\`.`);
  const free = (base) => {
    let slug2 = base;
    for (let i = 2; taken.has(`gap:${slug2}`); i++)
      slug2 = `${base}-${i}`;
    taken.add(`gap:${slug2}`);
    return slug2;
  };
  if (r.why) {
    const slug2 = free(`why-${tail(node.id)}`), low2 = node.title.charAt(0).toLowerCase() + node.title.slice(1);
    const gap2 = { id: `gap:${slug2}`, kind: "why", question: `Why do people ${low2}?`, category: "business", status: "answered", about: [node.id], answer: { says: sentence(words2), by, on } };
    return { files: /* @__PURE__ */ new Map([[`gaps/${slug2}.yaml`, (0, import_yaml3.stringify)(gap2, FORMAT2)]]), lines: [`${node.title}, why: ${sentence(words2)}`], message: `Say why: ${node.id}

${sentence(words2)}

Answered-by: ${by}
`, notify: [] };
  }
  if (r.says && node.type === "rule" && [node.review.author, node.fields.owner].includes(by)) {
    const doc = (0, import_yaml3.parseDocument)(read2(node.file));
    setRule(doc, words2, { by, on }, `session:${on}-from-the-page`);
    return { files: /* @__PURE__ */ new Map([[node.file, doc.toString(FORMAT2)]]), lines: [`Changed ${node.id}: ${sentence(words2)}`], message: `Change ${node.id}

${sentence(words2)}

Answered-by: ${by}
`, notify: (node.review.reviewed_by ?? []).filter((p) => p !== by) };
  }
  const slug = free(`${tail(node.id)}-${r.happens ? "not-what-happens" : "not-right"}`);
  const to = r.happens ? void 0 : [node.fields.owner, node.review.author].find((p) => typeof p === "string" && p !== by);
  const gap = {
    id: `gap:${slug}`,
    kind: "report",
    category: "business",
    status: "open",
    question: r.happens ? "What does the code do here, and which is right?" : "Is this right instead?",
    found: `${sentence(words2)}`,
    about: [node.id, ...r.app ? [r.app] : []],
    raised_by: by,
    ...to ? { route_to: to } : {},
    sources: [`session:${on}-from-the-page`]
  };
  return { files: /* @__PURE__ */ new Map([[`gaps/${slug}.yaml`, (0, import_yaml3.stringify)(gap, FORMAT2)]]), lines: [`${node.title}: ${sentence(words2)}${to ? ` Ask ${to}.` : ""}`], message: `Report on ${node.id}

${sentence(words2)}

Reported-by: ${by}
`, notify: to ? [to] : [] };
}
var isRaw3 = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var text = (v) => typeof v === "string" ? v : v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === "number" || typeof v === "boolean" ? String(v) : "";
function applyAnswers(repo, read2, block, now) {
  let doc;
  try {
    doc = (0, import_yaml3.parse)(block.replace(/^\s*```\w*\s*\n/, "").replace(/\n```\s*$/, ""));
  } catch {
    throw new AnswerError("That can't be read as answers. Copy the whole block from the page again.");
  }
  if (!isRaw3(doc) || !Array.isArray(doc.answers))
    throw new AnswerError("There are no `answers` in it. Copy the whole block from the page again.");
  const by = nameFor(repo, text(doc.by)), on = text(doc.on) || now;
  if (!by)
    throw new AnswerError("It doesn't say who answered. Put their name on the `by:` line.");
  const files = /* @__PURE__ */ new Map(), lines = [], notify = [];
  const readNow = (p) => files.get(p) ?? read2(p);
  const taken = new Set(repo.gaps.map((x) => x.id));
  for (const a of doc.answers) {
    if (!isRaw3(a))
      throw new AnswerError("Each answer has an `id` and an `answer`.");
    let w;
    if (a.id == null)
      w = applyRemark(repo, readNow, { about: text(a.about), ...a.says == null ? {} : { says: text(a.says) }, ...a.happens == null ? {} : { happens: text(a.happens) }, ...a.why == null ? {} : { why: text(a.why) }, ...a.app == null ? {} : { app: text(a.app) } }, by, on, taken);
    else {
      const gap = questionOf(repo, text(a.id)), said = text(a.answer).trim(), why = text(a.why).trim();
      if (!said)
        throw new AnswerError(`${gap.id} has no \`answer\`.`);
      const i = gap.options.findIndex((o) => plain3(o.says) === plain3(said));
      const yes = !!gap.guess && (plain3(said) === plain3(gap.guess) || plain3(said) === "yes");
      w = applyAnswer(repo, readNow, gap.id, { by, on, ...i >= 0 ? { option: i + 1 } : yes ? { yes: true } : { says: said }, ...why ? { why } : {} });
    }
    for (const [p, t] of w.files)
      files.set(p, t);
    lines.push(...w.lines);
    notify.push(...w.notify);
  }
  if (!files.size)
    throw new AnswerError("There are no answers in it.");
  const n = doc.answers.length;
  return { files, lines, message: `${n} answer${n === 1 ? "" : "s"} from ${by}

${lines.join("\n")}

Answered-by: ${by}
`, notify: [...new Set(notify)] };
}
function answerFiles(root, what) {
  const repo = load(root), read2 = (p) => readFileSync3(join3(root, p), "utf8");
  const w = "block" in what ? applyAnswers(repo, read2, what.block, today()) : applyAnswer(repo, read2, what.id, { ...what.given, on: what.given.on ?? today() });
  for (const [path, body] of w.files) {
    const at = join3(root, path);
    if (!existsSync3(dirname(at)))
      mkdirSync(dirname(at), { recursive: true });
    writeFileSync2(at, body);
  }
  return w;
}
function answerText(w) {
  const out = [...w.lines, "", ...[...w.files.keys()].map((f) => `wrote  ${f}`), "", "Commit with:", ...w.message.trimEnd().split("\n").map((l) => l ? `  ${l}` : "")];
  if (w.notify.length)
    out.push("", `Tell: ${w.notify.join(", ")}`);
  return out.join("\n");
}

// dist/src/affected.js
import { execFileSync } from "node:child_process";
function changedFiles(codeDir, base) {
  const out = execFileSync("git", ["-C", codeDir, "diff", "--relative", "--name-only", `${base}...HEAD`], { encoding: "utf8" });
  return out.split("\n").map((s) => s.trim()).filter(Boolean);
}
function affected(g, files, repoName) {
  const code = [];
  const claimed = /* @__PURE__ */ new Set();
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName)
      continue;
    const globs = fieldList(n, "paths");
    if (!globs.length)
      continue;
    const hit = files.filter((f) => matchesAny(f, globs));
    if (hit.length) {
      code.push({ node: n, files: hit });
      hit.forEach((f) => claimed.add(f));
    }
  }
  const ids = new Set(code.map((c) => c.node.id));
  const up = /* @__PURE__ */ new Set();
  for (const id of ids)
    for (const x of g.reach(id, "up"))
      up.add(x);
  const nodes = (pred) => [...up].map((id) => g.byId.get(id)).filter(pred).sort((a, b) => a.title.localeCompare(b.title));
  const dependents = [];
  const seen = new Set(ids);
  let frontier = [...ids];
  while (frontier.length) {
    const next = [];
    for (const id of frontier) {
      for (const e of g.edgesOf(id)) {
        if (e.type !== "depends_on" || e.to !== id || !g.live(e) || seen.has(e.from))
          continue;
        seen.add(e.from);
        next.push(e.from);
        const node = g.byId.get(e.from), on = g.byId.get(id);
        dependents.push({ node, on, calls: callsBetween(node, on).map((c) => c.call.route.text) });
      }
    }
    frontier = next;
  }
  const deliveredIds = new Set(g.edges.filter((e) => e.type === "realizes" && ids.has(e.from) && g.live(e)).map((e) => e.to));
  const delivered = [...deliveredIds].map((id) => g.byId.get(id)).sort((a, b) => a.title.localeCompare(b.title));
  const steps = stepsTouched(g, files, repoName);
  const changed = /* @__PURE__ */ new Set([...deliveredIds, ...steps.map((s) => s.useCase.id)]);
  const later = [...new Map([...changed].flatMap((id) => laterThan(g, id)).filter((h) => !changed.has(h.node.id)).map((h) => [h.node.id, h])).values()];
  const reached = nodes((n) => n.type === "use_case" && !deliveredIds.has(n.id));
  const isChanged = (ref) => {
    const r = refOf(ref);
    return !!r && (!repoName || r.repo === repoName) && files.includes(r.path);
  };
  return {
    files,
    code,
    unmapped: files.filter((f) => !claimed.has(f)),
    delivered,
    dependents,
    steps,
    later,
    data: dataReach(g, ids),
    reached,
    personas: nodes((n) => n.type === "persona"),
    objectives: nodes((n) => n.type === "objective"),
    governedBy: [...rulesOn(g, ids, deliveredIds).here].map((id) => g.byId.get(id)).sort((a, b) => a.title.localeCompare(b.title)),
    contradictions: g.edges.filter((e) => e.status === "contradicted" && (ids.has(e.from) || ids.has(e.to))),
    toDecide: decisions(g).filter((d) => isOpen(d) && d.sides.some((s) => s.code.some((c) => isChanged(c.ref)))),
    wrong: wrongs(g).filter((w) => !!w.ref && isChanged(w.ref))
  };
}
function dependentLine(d) {
  const repo = field(d.node, "repo"), onRepo = field(d.on, "repo");
  const where2 = repo && repo !== onRepo ? ` (${repo})` : "";
  const calls = d.calls.length ? `: ${d.calls.join(", ")}` : "";
  return `${d.node.title}${where2} on ${d.on.title}${calls}.`;
}
var decideLine = (d) => `${d.gap.question} ${sidesText(d)}${d.gap.route_to ? ` Ask ${d.gap.route_to}.` : ""}`;
function laterLine(g, h, trust) {
  const where2 = appsOf(g, h.node.id).map((x) => x.title).join(", ");
  return `${trust(h.node)}${where2 ? `, in ${where2}` : ""}, after ${h.beside.title}`;
}
function affectedText(g, a) {
  if (!a.code.length && !a.steps.length)
    return `None of the ${a.files.length} changed files is on the map.`;
  const out = [];
  const t = (n) => g.trust(n.id) === "read" ? n.title : `${n.title} (${trustWord(g, n.id)})`;
  if (a.toDecide.length)
    out.push("NOBODY HAS DECIDED, ask before merging:", ...a.toDecide.map((d) => `  ${decideLine(d)}`), "");
  if (a.contradictions.length || a.wrong.length) {
    out.push("KNOWN FALSE, check before merging:");
    for (const w of a.wrong)
      out.push(`  ${wrongSentence(g, w).replace(/`/g, "")}`);
    for (const e of a.contradictions)
      out.push(`  ${falseSentence(g, e)}. ${e.note ?? ""}`);
    out.push("");
  }
  if (a.code.length)
    out.push("Changed code:");
  for (const c of a.code)
    out.push(`  ${t(c.node)}: ${c.files.join(", ")}`);
  if (a.delivered.length)
    out.push("", "Delivers:", ...a.delivered.map((n) => `  ${t(n)}`));
  if (a.steps.length)
    out.push("", "Steps it changes:", ...a.steps.map((s) => `  ${touchedLine(s)}`));
  if (a.later.length)
    out.push("", "Comes after it, and starts from what it leaves:", ...a.later.map((h) => `  ${laterLine(g, h, t)}`));
  if (a.dependents.length)
    out.push("", "Code that depends on it:", ...a.dependents.map((d) => `  ${dependentLine(d)}`));
  if (a.data.length)
    out.push("", "Shares the data it writes with:", ...a.data.flatMap((d) => d.others.map((t2) => `  ${dataReachLine(d, t2)}`)));
  if (a.reached.length)
    out.push("", "Also reaches, through code that depends on it:", ...a.reached.map((n) => `  ${t(n)}`));
  if (a.personas.length)
    out.push("", `People: ${a.personas.map((n) => n.title).join(", ")}`);
  if (a.objectives.length)
    out.push(`Objectives: ${a.objectives.map((n) => n.title).join(", ")}`);
  if (a.governedBy.length) {
    out.push("", "Rules to re-check:");
    for (const r of a.governedBy)
      out.push(`  ${t(r)}: ${field(r, "statement") ?? ""}`);
  }
  if (a.unmapped.length)
    out.push("", `${a.unmapped.length} changed file(s) are not on the map.`);
  return out.join("\n");
}
function affectedMarkdown(g, a) {
  const out = ["### Orbit: what this change touches", ""];
  if (!a.code.length && !a.steps.length) {
    out.push(`None of the ${a.files.length} changed files is on the knowledge map. If this code serves someone, add it with the knowledge-interview skill.`);
    return out.join("\n") + "\n";
  }
  const t = (n) => `${n.title} \xB7 _${trustWord(g, n.id)}_`;
  if (a.toDecide.length)
    out.push("> [!WARNING]", "> **Nobody has decided what this code should do.** Ask before merging:", ...a.toDecide.map((d) => `> - ${decideLine(d)}`), "");
  if (a.contradictions.length || a.wrong.length) {
    out.push("> [!WARNING]", "> **Known false claims touch this code.** Check these before merging:");
    for (const w of a.wrong)
      out.push(`> - ${wrongSentence(g, w)}`);
    for (const e of a.contradictions)
      out.push(`> - ${falseSentence(g, e)}. ${e.note ?? ""}`);
    out.push("");
  }
  if (a.code.length)
    out.push(`**Changed code:** ${a.code.map((c) => c.node.title).join(", ")}`, "");
  if (a.personas.length)
    out.push(`A change here reaches ${a.delivered.length + a.reached.length} use case(s) for **${a.personas.map((p) => p.title).join(", ")}**.`, "");
  if (a.delivered.length)
    out.push("#### Directly delivered", "", ...a.delivered.map((n) => `- ${t(n)}`), "");
  if (a.steps.length)
    out.push("#### Steps it changes", "", ...a.steps.map((s) => `- ${touchedLine(s)}`), "");
  if (a.later.length)
    out.push("#### Comes after it", "", "These start from what the use cases above leave, so check them too.", "", ...a.later.map((h) => `- ${laterLine(g, h, t)}`), "");
  if (a.governedBy.length) {
    out.push("#### Governed by", "", "| Rule | Trust | Statement |", "|---|---|---|");
    for (const r of a.governedBy)
      out.push(`| ${r.title} | ${trustWord(g, r.id)} | ${(field(r, "statement") ?? "").replace(/\|/g, "\\|")} |`);
    out.push("");
  }
  if (a.dependents.length)
    out.push("#### Code that depends on it", "", ...a.dependents.map((d) => `- ${dependentLine(d)}`), "");
  if (a.data.length)
    out.push("#### Shares the data it writes with", "", ...a.data.flatMap((d) => d.others.map((t2) => `- ${dataReachLine(d, t2)}`)), "");
  if (a.reached.length) {
    out.push("<details><summary>Also reaches, through code that depends on it</summary>", "", ...a.reached.map((n) => `- ${t(n)}`), "", "</details>", "");
  }
  if (a.objectives.length)
    out.push(`**Objectives:** ${a.objectives.map((o) => o.title).join(", ")}`, "");
  if (a.unmapped.length)
    out.push(`_${a.unmapped.length} changed file(s) are not on the map._`, "");
  return out.join("\n").trimEnd() + "\n";
}

// dist/src/diff.js
import { execFileSync as execFileSync2 } from "node:child_process";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
var BIG = 512 * 1024 * 1024;
var git = (dir, args) => execFileSync2("git", ["-C", dir, ...args], { encoding: "utf8" });
function gitSource(root, ref, folder) {
  const abs = resolve(root);
  const run = (args, input) => execFileSync2("git", [...folder === void 0 ? ["-C", abs] : ["--git-dir", abs], ...args], { input, stdio: [input === void 0 ? "ignore" : "pipe", "pipe", "ignore"], maxBuffer: BIG, windowsHide: true });
  const prefix = folder ?? git(abs, ["rev-parse", "--show-prefix"]).trim();
  const blobs = /* @__PURE__ */ new Map();
  try {
    for (const line2 of run(["ls-tree", "-r", "-z", "--full-tree", `${ref}:${prefix.replace(/\/$/, "")}`]).toString("utf8").split("\0")) {
      const [, sha, path] = line2.match(/^\d+ blob (\w+)\t([\s\S]+)$/) ?? [];
      if (path)
        blobs.set(path, sha);
    }
  } catch {
  }
  let texts;
  const all = () => {
    const shas = [...new Set([...blobs].filter(([p]) => /\.ya?ml$/i.test(p)).map(([, sha]) => sha))], out = /* @__PURE__ */ new Map();
    const raw = shas.length ? run(["cat-file", "--batch"], shas.join("\n") + "\n") : Buffer.alloc(0);
    for (let at = 0; at < raw.length; ) {
      const end = raw.indexOf(10, at), [sha, , size] = raw.toString("latin1", at, end).split(" ");
      out.set(sha, raw.toString("utf8", end + 1, end + 1 + Number(size)));
      at = end + 2 + Number(size);
    }
    return out;
  };
  return {
    list: (dir) => [...blobs.keys()].filter((p) => p.startsWith(dir + "/")).sort(),
    read: (p) => (texts ??= all()).get(blobs.get(p) ?? "") ?? run(["show", `${ref}:${prefix}${p}`]).toString("utf8"),
    exists: (p) => blobs.has(p)
  };
}
var stampedLinks = (a, b) => {
  const out = /* @__PURE__ */ new Map();
  for (const l of b.links) {
    const was = a.links.find((x) => x.type === l.type && x.to === l.to);
    if (!was && l.status === "contradicted" && l.stamp) {
      out.set(`${l.type}>${l.to}`, l);
      continue;
    }
    if (!was || was.status === l.status || !l.stamp || isDeepStrictEqual(was.stamp, l.stamp))
      continue;
    if (l.status !== "confirmed" && l.status !== "contradicted")
      continue;
    out.set(`${l.type}>${l.to}`, l);
  }
  return out;
};
var arrivedOn = (a, b, sideways) => b.links.filter((l) => l.status === "proposed" && sideways.has(l.type) && !a.links.some((x) => x.type === l.type && x.to === l.to)).map((l) => `${l.type}>${l.to}`);
var substantiveChanges = (a, b, m, arrived) => {
  const out = [];
  if (a.title !== b.title)
    out.push("title");
  for (const f of SUBSTANTIVE_FIELDS)
    if (f !== "title" && !isDeepStrictEqual(a.fields[f], b.fields[f]))
      out.push(f);
  if (!isDeepStrictEqual(statedSteps(a), statedSteps(b)))
    out.push("steps");
  const to = (id) => m.retarget.get(id) ?? id;
  const stamped = stampedLinks(a, b);
  const was = (l) => a.links.find((x) => x.type === l.type && x.to === l.to);
  const statusOf = (l) => stamped.has(`${l.type}>${l.to}`) ? was(l)?.status : l.status;
  const before = new Set(a.links.filter((l) => to(l.to) !== a.id).map((l) => `${l.type}>${to(l.to)}>${l.status}`));
  const after = new Set(b.links.map((l) => `${l.type}>${l.to}>${statusOf(l)}`));
  const taken = m.takenOver.get(b.id) ?? /* @__PURE__ */ new Set();
  const lost = [...before].some((k) => !after.has(k));
  const rejectedFresh = (l) => stamped.has(`${l.type}>${l.to}`) && !was(l);
  const gained = b.links.some((l) => !rejectedFresh(l) && !before.has(`${l.type}>${l.to}>${statusOf(l)}`) && !taken.has(`${l.type}>${l.to}`) && !arrived.includes(`${l.type}>${l.to}`));
  if (lost || gained)
    out.push("links");
  return out;
};
var same = (a, b) => a.toLowerCase() === b.toLowerCase();
function diffRepos(base, head, actor, approvedBy) {
  const before = new Map(base.nodes.map((n) => [n.id, n]));
  const after = new Map(head.nodes.map((n) => [n.id, n]));
  const changes = [];
  const problems = [];
  const err = (n, message) => problems.push({ level: "error", file: n.file, id: n.id, message });
  const warn = (n, message) => problems.push({ level: "warning", file: n.file, id: n.id, message });
  const sideways = new Set(head.config.links.filter((l) => l.up === "none").map((l) => l.id));
  const merges = { retarget: /* @__PURE__ */ new Map(), takenOver: /* @__PURE__ */ new Map() };
  const alreadyMerged = mergedInto(base);
  for (const [old, kept2] of mergedInto(head)) {
    if (alreadyMerged.get(old) === kept2 || !before.has(old) || after.has(old))
      continue;
    merges.retarget.set(old, kept2);
  }
  for (const [old, kept2] of merges.retarget) {
    const set = merges.takenOver.get(kept2) ?? /* @__PURE__ */ new Set();
    for (const l of before.get(old).links)
      set.add(`${l.type}>${merges.retarget.get(l.to) ?? l.to}`);
    merges.takenOver.set(kept2, set);
  }
  for (const [id, b] of after) {
    const a = before.get(id);
    const newReviewers = (b.review.reviewed_by ?? []).filter((p) => !(a?.review.reviewed_by ?? []).includes(p));
    const fresh = a ? arrivedOn(a, b, sideways) : [];
    const substantive = a ? substantiveChanges(a, b, merges, fresh) : [];
    const arrived = fresh.filter((l) => !merges.takenOver.get(id)?.has(l)).map((l) => l.replace(">", " "));
    const reviewOnly = !!a && !substantive.length && !arrived.length && a.review.author === b.review.author && b.review.author !== actor;
    if (actor && newReviewers.includes(actor) && !reviewOnly) {
      err(b, `${actor} added themselves as a reviewer while changing it. Confirm it in a change that does nothing else, or have someone else review it.`);
    }
    const newStamp = b.review.stamp && !isDeepStrictEqual(a?.review.stamp, b.review.stamp) ? b.review.stamp : void 0;
    if (actor && newStamp && !same(newStamp.by, actor))
      err(b, `The stamp names ${newStamp.by}, but ${actor} made this change. Only the person who makes a call can stamp it.`);
    if (a) {
      for (const l of stampedLinks(a, b).values()) {
        const name2 = `${l.type} ${l.to}`;
        if (actor && !same(l.stamp.by, actor))
          err(b, `The stamp on ${name2} names ${l.stamp.by}, but ${actor} made this change. Only the person who makes a call can stamp it.`);
        if (l.status === "confirmed" && b.review.author && same(l.stamp.by, b.review.author))
          err(b, `${l.stamp.by} wrote ${b.title}, so someone else confirms its links.`);
      }
    }
    if (approvedBy) {
      for (const p of newReviewers) {
        if (p === actor || approvedBy.some((a2) => same(a2, p)))
          continue;
        err(b, `${p} is named as a reviewer but has not approved this pull request. Ask ${p} to approve it, or take the name off.`);
      }
    }
    if (!a) {
      changes.push({ id, kind: "added", statusTo: b.status, substantive: [] });
      if (b.status === "confirmed" && !b.review.bypass) {
        if (actor && b.review.author === actor)
          err(b, "New knowledge arrives as proposed. Someone other than its author confirms it in a later change.");
      }
      if (b.status === "confirmed" && b.review.bypass)
        warn(b, `Added as single source: ${b.review.bypass}`);
      continue;
    }
    if (a.review.evidence === "inferred" && b.review.evidence !== "inferred" && b.status !== "contradicted") {
      const spokenNow = (b.review.sources ?? []).some((s) => isSpoken(s) && !(a.review.sources ?? []).includes(s));
      if (!spokenNow && !newStamp) {
        err(b, "Taking `review.evidence: inferred` off says a person stands behind it now. Add their words as a source (`interview:\u2026` or `session:\u2026`), or have them override it.");
      }
    }
    const own = (n, mark) => (Array.isArray(n.fields.steps) ? n.fields.steps : []).filter((s) => s?.evidence === "inferred" === mark).map((s) => s?.id);
    const nowStated = own(b, false).filter((s) => own(a, true).includes(s));
    if (nowStated.length && !newStamp && !(b.review.sources ?? []).some((s) => isSpoken(s) && !(a.review.sources ?? []).includes(s))) {
      err(b, `Taking \`evidence: inferred\` off ${nowStated.join(", ")} says a person described it. Add their words as a source (\`interview:\u2026\` or \`session:\u2026\`), or leave it as read from the code.`);
    }
    const statusChanged = a.status !== b.status;
    if (!substantive.length && !statusChanged && !arrived.length && isDeepStrictEqual(a.review, b.review))
      continue;
    changes.push({ id, kind: "changed", statusFrom: a.status, statusTo: b.status, substantive, ...arrived.length ? { arrived } : {} });
    if (b.status === "confirmed" && !isRead(b.type)) {
      const independent = newReviewers.filter((p) => p !== b.review.author && (p !== actor || reviewOnly));
      if (a.status !== "confirmed") {
        if (actor && actor === b.review.author && !b.review.bypass)
          err(b, `${actor} cannot confirm their own knowledge.`);
        if (!independent.length && !b.review.bypass)
          err(b, "Confirming needs a new reviewer in `review.reviewed_by` who is neither the author nor the person making this change.");
      } else if (substantive.length && !independent.length && !b.review.bypass) {
        err(b, `Substantive edit to confirmed knowledge (${substantive.join(", ")}). Set status back to proposed, or have someone other than the author and the person making this change re-review it.`);
      }
      if (substantive.length && b.review.stamp && !newStamp && !independent.length) {
        err(b, `Edited after ${b.review.stamp.by}'s call (${substantive.join(", ")}). Make a new call with the reason, set it back to proposed, or have someone else review it.`);
      }
      if (newStamp)
        warn(b, `${a.status === "contradicted" ? "Known false overturned" : "Overridden"} by ${newStamp.by}: ${b.review.bypass ?? ""}`);
      else if (b.review.bypass && !a.review.bypass)
        warn(b, `Confirmed on one person's word: ${b.review.bypass}`);
    }
    if (a.status === "confirmed" && b.status === "contradicted")
      warn(b, `Confirmed knowledge is now recorded as false${newStamp ? ` by ${newStamp.by}` : ""}. Check what depends on it.`);
  }
  for (const [id, a] of before) {
    if (after.has(id))
      continue;
    const kept2 = merges.retarget.get(id);
    if (kept2) {
      changes.push({ id, kind: "merged", into: kept2, statusFrom: a.status, substantive: [] });
      if (a.status === "confirmed") {
        const approvers = approvedBy?.filter((p) => !actor || !same(p, actor));
        if (approvers && !approvers.length) {
          problems.push({ level: "error", file: a.file, id, message: `Reviewed knowledge is merged into ${kept2}. Someone other than the person making this change approves the pull request: that approval is the decision that they are the same.` });
        } else
          problems.push({ level: "warning", file: a.file, id, message: `Reviewed knowledge is merged into ${kept2}. Approving this pull request is the decision that they are the same thing.` });
      }
      continue;
    }
    changes.push({ id, kind: "removed", statusFrom: a.status, substantive: [] });
    if (a.status === "confirmed")
      problems.push({ level: "warning", file: a.file, id, message: "Confirmed knowledge was deleted. If it is wrong, record it as contradicted with a note instead." });
  }
  const readingOf = (n) => n?.reading ? { ...n.reading, file: "" } : void 0;
  const read2 = [...after.values()].filter((n) => n.reading && !isDeepStrictEqual(readingOf(before.get(n.id)), readingOf(n))).map((n) => n.id);
  const wasOpen = new Map(base.gaps.map((x) => [x.id, x.status]));
  const answered2 = head.gaps.filter((x) => x.status === "answered" && wasOpen.get(x.id) !== "answered").map((x) => x.id);
  return { changes, read: read2, answered: answered2, problems };
}
function diffAgainst(root, ref, actor, approvedBy) {
  return diffRepos(loadFrom(gitSource(root, ref), root), load(root), actor, approvedBy);
}
function diffText(r) {
  if (!r.changes.length && !r.problems.length && !r.read.length && !r.answered.length)
    return "No knowledge changed.";
  const out = [];
  for (const c of r.changes) {
    const status = c.kind === "merged" ? ` into ${c.into}` : c.kind === "changed" && c.statusFrom !== c.statusTo ? ` ${c.statusFrom} \u2192 ${c.statusTo}` : c.statusTo ? ` (${c.statusTo})` : "";
    out.push(`${c.kind.padEnd(8)} ${c.id}${status}${c.substantive.length ? `  [${c.substantive.join(", ")}]` : ""}${c.arrived ? `  new links: ${c.arrived.join(", ")}` : ""}`);
  }
  for (const id of r.answered)
    out.push(`${"answered".padEnd(8)} ${id}`);
  if (r.read.length)
    out.push(`${"read".padEnd(8)} ${r.read.join(", ")}  (from the code; nothing to review)`);
  if (r.problems.length) {
    out.push("");
    for (const p of r.problems)
      out.push(`${p.level === "error" ? "error  " : "warning"} ${p.id ?? p.file}: ${p.message}`);
  }
  return out.join("\n");
}

// dist/src/similar.js
var STOP = new Set("a an the of to for and or in on at by with is are be been from as it its that this these those their they them who what when where which can may must not no do does per via into than then so if".split(" "));
var CODE_NOISE = new Set("asp aspx ascx asa asmx inc vb vbs vbproj cs csproj js ts dll exe config sql cls bas frm fn tbl lib".split(" "));
function stem2(w) {
  if (w.length > 4 && w.endsWith("ies"))
    return w.slice(0, -3) + "y";
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss"))
    return w.slice(0, -1);
  return w;
}
var words = (s) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w) && !CODE_NOISE.has(w)).map(stem2));
var overlap = (a, b) => {
  const shared2 = [...a].filter((w) => b.has(w));
  const union = (/* @__PURE__ */ new Set([...a, ...b])).size;
  return { shared: shared2, j: union ? shared2.length / union : 0 };
};
var BY_SURROUNDINGS = /* @__PURE__ */ new Set(["persona", "objective", "concept"]);
var differentAction = (a, b) => {
  if (a.type !== "use_case")
    return false;
  const first2 = (n) => [...words(n.title)][0];
  return first2(a) !== first2(b);
};
var list2 = (xs) => xs.length <= 2 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
function similar(g, touched, limit = 10) {
  const name2 = (id) => g.byId.get(id)?.title ?? id;
  const neighbors = /* @__PURE__ */ new Map();
  for (const n of g.nodes) {
    neighbors.set(n.id, new Set(g.edgesOf(n.id).filter((e) => e.status !== "contradicted").map((e) => e.from === n.id ? e.to : e.from)));
  }
  const byType = /* @__PURE__ */ new Map();
  for (const n of g.nodes) {
    if (n.status === "contradicted")
      continue;
    byType.set(n.type, [...byType.get(n.type) ?? [], n]);
  }
  const duplicates = [];
  const rules = [];
  for (const [type, ns] of byType) {
    for (let i = 0; i < ns.length; i++) {
      for (let k = i + 1; k < ns.length; k++) {
        let [a, b] = [ns[i], ns[k]];
        if (touched && !touched.has(a.id) && !touched.has(b.id))
          continue;
        if (touched && !touched.has(a.id))
          [a, b] = [b, a];
        if (saidDistinct(a, b))
          continue;
        const reasons = [];
        let rank3 = 0;
        const ta = words(a.title), tb = words(b.title);
        const t = overlap(ta, tb);
        const same2 = [...ta].sort().join(" ") === [...tb].sort().join(" ") && ta.size > 0;
        if (same2) {
          reasons.push("They have the same title.");
          rank3 += 5;
        } else if (t.shared.length && t.j >= 0.5 && !differentAction(a, b)) {
          reasons.push(`Their titles share ${list2(t.shared.map((w) => `"${w}"`))}.`);
          rank3 += 3 * t.j;
        }
        const x = overlap(words(`${a.title} ${gist(a)}`), words(`${b.title} ${gist(b)}`));
        if (x.shared.length >= 3 && x.j >= 0.4) {
          reasons.push(`Their descriptions share ${x.shared.length} words (${x.shared.slice(0, 5).join(", ")}).`);
          rank3 += 2 * x.j;
        }
        const na = new Set([...neighbors.get(a.id)].filter((id) => id !== b.id));
        const nb = new Set([...neighbors.get(b.id)].filter((id) => id !== a.id));
        const nbh = overlap(na, nb);
        const wordy = reasons.length > 0;
        const surroundings = nbh.shared.length >= 2 && nbh.j >= (wordy ? 0.34 : 0.67);
        if (surroundings && (wordy || BY_SURROUNDINGS.has(type))) {
          const shown = nbh.shared.slice(0, 3).map(name2);
          reasons.push(`Both are linked to ${list2(shown)}${nbh.shared.length > 3 ? ` and ${nbh.shared.length - 3} more` : ""}.`);
          rank3 += 2 * nbh.j;
        }
        if (surroundings && !wordy && t.shared.length && !differentAction(a, b))
          reasons.unshift(`Their titles share ${list2(t.shared.map((w) => `"${w}"`))}.`);
        if (reasons.length)
          duplicates.push({ a: a.id, b: b.id, type, reasons, rank: rank3 });
        else if (type === "rule") {
          const shared2 = nbh.shared.filter((id) => ["use_case", "concept"].includes(g.byId.get(id)?.type ?? ""));
          if (shared2.length)
            rules.push({ a: a.id, b: b.id, shared: shared2 });
        }
      }
    }
  }
  duplicates.sort((p, q) => q.rank - p.rank || p.a.localeCompare(q.a));
  rules.sort((p, q) => q.shared.length - p.shared.length || p.a.localeCompare(q.a));
  const cap = (xs) => limit > 0 ? xs.slice(0, limit) : xs;
  return { duplicates: cap(duplicates), rules: cap(rules) };
}
function touchedBetween(base, head) {
  const key2 = (n) => JSON.stringify({ t: n.title, s: n.status, f: n.fields, l: n.links, r: n.review });
  const before = new Map(base.nodes.map((n) => [n.id, key2(n)]));
  return new Set(head.nodes.filter((n) => before.get(n.id) !== key2(n)).map((n) => n.id));
}
var label = (g, id) => {
  const n = g.byId.get(id);
  return `${n.title} (${g.label(n.type).toLowerCase()}, ${TRUST_WORDS[g.trust(id)]})`;
};
function similarText(g, s) {
  if (!s.duplicates.length && !s.rules.length)
    return "Nothing on the map looks written twice.";
  const out = [];
  if (s.duplicates.length) {
    out.push(`Possibly the same thing (${s.duplicates.length})`);
    for (const d of s.duplicates)
      out.push(`  ${d.a}  ${label(g, d.a)}`, `  ${d.b}  ${label(g, d.b)}`, `    ${d.reasons.join(" ")}`, "");
  }
  if (s.rules.length) {
    out.push(`Rules to read together (${s.rules.length})`);
    for (const r of s.rules) {
      out.push(`  ${r.a}  ${g.byId.get(r.a).title}`, `  ${r.b}  ${g.byId.get(r.b).title}`, `    Both are on ${list2(r.shared.map((id) => g.byId.get(id).title))}.`, "");
    }
  }
  return out.join("\n").trimEnd();
}
var COMMENT_MARKER = "<!-- orbit-similar -->";
function similarMarkdown(g, s, replyTo = "@claude") {
  if (!s.duplicates.length)
    return "";
  const out = [COMMENT_MARKER, "### Possibly already on the map", ""];
  for (const d of s.duplicates) {
    out.push(`- **${label(g, d.a)}** may be the same as **${label(g, d.b)}**. ${d.reasons.join(" ")}`);
  }
  out.push("", s.duplicates.length === 1 ? "Is it the same thing?" : "Are these the same things?", `Reply on this pull request starting with \`${replyTo}\`: say "same", or say how they differ in a sentence. The change is made for you, and nothing is decided until someone answers.`);
  return out.join("\n");
}

// dist/src/stamp.js
var import_yaml4 = __toESM(require_dist(), 1);
import { readFileSync as readFileSync4, writeFileSync as writeFileSync3 } from "node:fs";
import { join as join4 } from "node:path";
var StampError = class extends Error {
};
var OVERRIDABLE = ["title", "summary", "statement", "definition", "goal", "measure", "applies_when", "rationale"];
var FORMAT3 = { lineWidth: 0, flowCollectionPadding: false };
var DAY5 = /^\d{4}-\d{2}-\d{2}$/;
var parseLinkRef = (s) => {
  const cut = s.indexOf(">");
  if (cut <= 0)
    throw new StampError(`Name the link as <type>><to>, e.g. enforces>rule:late-orders; got "${s}".`);
  return { type: s.slice(0, cut), to: s.slice(cut + 1) };
};
var people = (...lists) => [...new Set(lists.flat().filter((p) => !!p))];
function applyCall(text5, node, call, on, config, link) {
  const by = call.by.trim();
  if (!by)
    throw new StampError("Say who is making this call: the person signed in.");
  if (!DAY5.test(on))
    throw new StampError(`The day must look like 2026-11-25; got "${on}".`);
  if (call.kind !== "confirm" && !call.reason.trim()) {
    throw new StampError(call.kind === "override" ? "Say why your word is enough: the reason goes on the claim." : "Say why it is wrong: the reason goes on the claim, so nobody repeats it.");
  }
  const doc = (0, import_yaml4.parseDocument)(text5);
  const r = node.review;
  const stamp = { by, on };
  if (isRead(node.type) && call.kind !== "reject")
    throw new StampError(`${node.title} is code, and what it does is read from it. Nobody has to confirm that. If the map has it wrong, read the code again; if the code itself is wrong, that is something to decide.`);
  if (link)
    return applyToLink(doc, node, call, stamp, link);
  switch (call.kind) {
    case "confirm": {
      if (node.status === "contradicted")
        throw new StampError(`${node.title} is recorded as known false. If it is right after all, override it with your reason.`);
      if (r.evidence === "inferred") {
        throw new StampError(`Nobody has said ${node.title} yet: it was read out of ${(r.sources ?? []).join(", ") || "code or documents"}. Say it in your own words with an override, or in an interview, so a person stands behind it before anyone confirms it.`);
      }
      if (r.author === by)
        throw new StampError(`You wrote ${node.title}, so someone else confirms it. To vouch for it on your own word, override it with your reason.`);
      if (node.status === "confirmed" && !r.bypass && r.reviewed_by?.includes(by))
        throw new StampError(`You already confirmed ${node.title}.`);
      if (config.review.require_source && !r.sources?.length) {
        throw new StampError(`Nothing says where ${node.title} came from, and a review needs a source. Add one, or override it to vouch for it on your own word.`);
      }
      doc.set("status", "confirmed");
      const rb = doc.getIn(["review", "reviewed_by"], true);
      if ((0, import_yaml4.isSeq)(rb)) {
        if (!rb.items.some((it) => ((0, import_yaml4.isScalar)(it) ? it.value : it) === by))
          rb.add(doc.createNode(by));
      } else
        doc.setIn(["review", "reviewed_by"], doc.createNode([by]));
      doc.deleteIn(["review", "bypass"]);
      doc.deleteIn(["review", "stamp"]);
      return { text: doc.toString(FORMAT3), message: `Confirm ${node.id}

Reviewed-by: ${by}
`, notify: [] };
    }
    case "override": {
      const keys = Object.keys(call.set);
      const bad = keys.filter((k) => !OVERRIDABLE.includes(k));
      if (bad.length)
        throw new StampError(`An override changes the words of a claim (${OVERRIDABLE.join(", ")}); it cannot set ${bad.join(", ")}.`);
      const current = (k) => k === "title" ? node.title : node.fields[k];
      const changed = keys.filter((k) => current(k) !== call.set[k]);
      const reviewedAsIs = node.status === "confirmed" && !r.bypass && (r.reviewed_by ?? []).some((p) => p !== r.author);
      if (!changed.length && reviewedAsIs)
        throw new StampError(`${node.title} is already Reviewed. An override changes it, or vouches for something nobody else has checked.`);
      for (const k of changed)
        doc.set(k, call.set[k]);
      if (node.status === "contradicted") {
        doc.delete("notes");
        doc.delete("note");
      }
      doc.set("status", "confirmed");
      doc.setIn(["review", "author"], by);
      doc.deleteIn(["review", "reviewed_by"]);
      doc.deleteIn(["review", "evidence"]);
      doc.setIn(["review", "bypass"], call.reason.trim());
      doc.setIn(["review", "stamp"], doc.createNode(stamp, { flow: true }));
      const what = changed.length ? `Override ${node.id}` : `Vouch for ${node.id}`;
      return {
        text: doc.toString(FORMAT3),
        message: `${what}

${call.reason.trim()}

Overridden-by: ${by}
`,
        notify: people(r.author, r.reviewed_by, r.stamp?.by).filter((p) => p !== by)
      };
    }
    case "reject": {
      if (node.status === "contradicted")
        throw new StampError(`${node.title} is already recorded as known false.`);
      doc.set("status", "contradicted");
      doc.delete("note");
      doc.set("notes", call.reason.trim());
      doc.deleteIn(["review", "reviewed_by"]);
      doc.deleteIn(["review", "bypass"]);
      doc.setIn(["review", "stamp"], doc.createNode(stamp, { flow: true }));
      return {
        text: doc.toString(FORMAT3),
        message: `Reject ${node.id}

${call.reason.trim()}

Rejected-by: ${by}
`,
        notify: people(r.author, r.reviewed_by, r.stamp?.by).filter((p) => p !== by)
      };
    }
  }
}
function applyToLink(doc, node, call, stamp, ref) {
  const at = node.links.findIndex((l2) => l2.type === ref.type && l2.to === ref.to);
  if (at < 0) {
    if (call.kind !== "reject")
      throw new StampError(`${node.title} has no "${ref.type}" link to ${ref.to}.`);
    const items = doc.get("links", true);
    const link = doc.createNode({ to: ref.to, type: ref.type, status: "contradicted", note: call.reason.trim(), stamp }, { flow: false });
    const st = link.get("stamp", true);
    if ((0, import_yaml4.isMap)(st))
      st.flow = true;
    if ((0, import_yaml4.isSeq)(items))
      items.items.push(link);
    else
      doc.set("links", doc.createNode([link]));
    const name3 = `${node.id} ${ref.type} ${ref.to}`;
    return { text: doc.toString(FORMAT3), message: `Reject link ${name3}

${call.reason.trim()}

Rejected-by: ${stamp.by}
`, notify: [] };
  }
  const l = node.links[at];
  const seq = doc.get("links", true);
  const item = (0, import_yaml4.isSeq)(seq) ? seq.items[at] : void 0;
  if (!(0, import_yaml4.isMap)(item))
    throw new StampError(`Cannot find that link in ${node.file}.`);
  const m = item;
  const name2 = `${node.id} ${ref.type} ${ref.to}`;
  switch (call.kind) {
    case "confirm": {
      if (l.status === "contradicted")
        throw new StampError("That link is recorded as known false. Change it in a pull request if it is right after all.");
      if (l.status === "confirmed")
        throw new StampError("That link is already confirmed.");
      if (node.review.author === stamp.by)
        throw new StampError(`You wrote ${node.title}, so someone else confirms its links.`);
      if (node.status !== "confirmed" && node.status !== "stale")
        throw new StampError(`Confirm ${node.title} first: a link can only be confirmed on a node whose own review is recorded.`);
      m.set("status", "confirmed");
      m.set("stamp", doc.createNode(stamp, { flow: true }));
      return { text: doc.toString(FORMAT3), message: `Confirm link ${name2}

Reviewed-by: ${stamp.by}
`, notify: [] };
    }
    case "reject": {
      if (l.status === "contradicted")
        throw new StampError("That link is already recorded as known false.");
      m.set("status", "contradicted");
      m.set("note", call.reason.trim());
      m.set("stamp", doc.createNode(stamp, { flow: true }));
      return {
        text: doc.toString(FORMAT3),
        message: `Reject link ${name2}

${call.reason.trim()}

Rejected-by: ${stamp.by}
`,
        notify: people(node.review.author, l.stamp?.by).filter((p) => p !== stamp.by)
      };
    }
    case "override":
      throw new StampError("A link is confirmed or rejected; to point it somewhere else, override the node it belongs to or change it in a pull request.");
  }
}
function stampFile(root, id, call, opts = {}) {
  const repo = load(root);
  const node = repo.nodes.find((n) => n.id === id);
  if (!node)
    throw new StampError(`No node "${id}".`);
  if (opts.link && !node.links.some((l) => l.type === opts.link.type && l.to === opts.link.to)) {
    const target = repo.nodes.find((n) => n.id === opts.link.to);
    const def = repo.config.links.find((l) => l.id === opts.link.type);
    if (!target)
      throw new StampError(`No node "${opts.link.to}".`);
    if (!def || !def.from.includes(node.type) || !def.to.includes(target.type))
      throw new StampError(`A ${node.type} cannot "${opts.link.type}" a ${target.type}, so there is nothing to reject.`);
  }
  const path = join4(root, node.file);
  const on = opts.on ?? today();
  const r = applyCall(readFileSync4(path, "utf8"), node, call, on, repo.config, opts.link);
  writeFileSync3(path, r.text);
  return { ...r, file: node.file };
}
function stampText(r) {
  const out = [`changed  ${r.file}`, "", "Commit with:", ...r.message.trimEnd().split("\n").map((l) => l ? `  ${l}` : "")];
  if (r.notify.length)
    out.push("", `Tell: ${r.notify.join(", ")}`);
  return out.join("\n");
}

// dist/src/viz.js
import { readFileSync as readFileSync5 } from "node:fs";
import { dirname as dirname2, join as join5 } from "node:path";
import { fileURLToPath } from "node:url";

// dist/src/journeys.js
var byTitle6 = (a, b) => a.title.localeCompare(b.title);
var ends = (g, id, back) => g.edgesOf(id).filter((e) => e.type === "comes_after" && (back ? e.from : e.to) === id && g.live(e));
var peopleOf = (g, id) => g.edgesOf(id).filter((e) => e.type === "serves" && e.from === id && g.live(e)).map((e) => g.byId.get(e.to));
var stopsOf = (s) => [s, ...s.next.flatMap(stopsOf)];
function reachedFrom(g, start) {
  const on = /* @__PURE__ */ new Set([start.id]);
  for (const id of on)
    for (const e of ends(g, id, false))
      on.add(e.from);
  const before = new Map([...on].map((id) => [id, new Set(earlierThan(g, id).map((h) => h.node.id))]));
  for (let cut = true; cut; ) {
    cut = false;
    for (const id of on) {
      if (id === start.id)
        continue;
      const needs = ends(g, id, true).map((e) => e.to);
      const here = needs.filter((x) => on.has(x));
      const elsewhere = needs.some((x) => !on.has(x) && here.some((h) => before.get(h).has(x)));
      if (here.length && !elsewhere)
        continue;
      on.delete(id);
      cut = true;
    }
  }
  return on;
}
function journeyFrom2(g, start) {
  const on = reachedFrom(g, start);
  const depth = new Map([...on].map((id) => [id, 0]));
  for (let pass = 0, moved = true; moved && pass < on.size; pass++) {
    moved = false;
    for (const id of on)
      for (const e of id === start.id ? [] : ends(g, id, true))
        if (on.has(e.to) && depth.get(id) < depth.get(e.to) + 1) {
          depth.set(id, depth.get(e.to) + 1);
          moved = true;
        }
  }
  const after = /* @__PURE__ */ new Map();
  for (const id of on) {
    if (id === start.id)
      continue;
    const [last2] = ends(g, id, true).filter((e) => on.has(e.to)).sort((a, b) => depth.get(b.to) - depth.get(a.to));
    after.set(last2.to, [...after.get(last2.to) ?? [], last2]);
  }
  const placed2 = /* @__PURE__ */ new Set();
  const size = (s) => 1 + Math.max(0, ...s.next.map(size));
  const build = (id, link) => {
    placed2.add(id);
    const next = (after.get(id) ?? []).filter((e) => !placed2.has(e.from)).map((e) => build(e.from, e));
    return { node: g.byId.get(id), ...link ? { link } : {}, next: next.sort((a, b) => size(b) - size(a) || byTitle6(a.node, b.node)) };
  };
  return build(start.id);
}
function journeysByPerson(g) {
  const useCases = g.ofType("use_case").filter((u) => u.status !== "contradicted").sort(byTitle6);
  const covered = /* @__PURE__ */ new Set();
  const journeys = [];
  const add = (u) => {
    const j = journeyFrom2(g, u);
    for (const s of stopsOf(j))
      covered.add(s.node.id);
    journeys.push(j);
  };
  for (const u of useCases)
    if (!ends(g, u.id, true).length)
      add(u);
  for (const u of useCases)
    if (!covered.has(u.id))
      add(u);
  const out = /* @__PURE__ */ new Map();
  const of = (person2) => {
    const key2 = person2?.id ?? null;
    if (!out.has(key2))
      out.set(key2, { person: person2, starts: [], alone: [], partOf: [] });
    return out.get(key2);
  };
  for (const j of journeys) {
    const people2 = peopleOf(g, j.node.id);
    if (!j.next.length) {
      for (const p of people2.length ? people2 : [null])
        of(p).alone.push(j.node);
      continue;
    }
    const [whose = null] = people2;
    of(whose).starts.push(j);
    const theirs = /* @__PURE__ */ new Map();
    for (const s of stopsOf(j))
      for (const p of peopleOf(g, s.node.id))
        if (p !== whose)
          theirs.set(p, [...theirs.get(p) ?? [], s.node]);
    for (const [p, stops] of theirs)
      of(p).partOf.push({ start: j.node, stops });
  }
  const length = (p) => Math.max(0, ...p.starts.map((s) => stopsOf(s).length));
  for (const p of out.values())
    p.starts.sort((a, b) => stopsOf(b).length - stopsOf(a).length || byTitle6(a.node, b.node));
  return [...out.values()].sort((a, b) => Number(!a.person) - Number(!b.person) || length(b) - length(a) || b.alone.length - a.alone.length || (a.person && b.person ? byTitle6(a.person, b.person) : 0));
}

// dist/src/tiles.js
function rowOf2(start) {
  const cols = [];
  const place = (s, k, from2) => {
    (cols[k] ??= []).push({ id: s.node.id, ...from2 && from2.node.id !== cols[k - 1][0].id ? { after: from2.node.id } : {} });
    for (const n of s.next)
      place(n, k + 1, s);
  };
  place(start, 0);
  return { goal: field(start.node, "goal") ?? start.node.title, cols };
}
var once = (xs, key2) => [...new Map(xs.map((x) => [key2(x), x])).values()];
function stepOf(g, j, s) {
  const own = s.calls.length + s.reads.length + s.changes.length > 0;
  const linked = (type) => own ? [] : j.needs.filter((b) => b.node.type === type && b.steps.includes(s.id));
  const data = own ? [] : j.data.filter((b) => b.node.type === "concept" && b.steps.includes(s.id));
  const concept = (n) => ({ name: n.title, db: null, concept: n.id });
  return {
    id: s.id,
    n: s.n,
    when: s.when ?? null,
    title: s.title,
    person: s.person ?? null,
    system: s.system ?? null,
    at: s.at,
    count: s.count,
    sharing: s.sharing,
    files: once(s.code.map((c) => {
      const path = c.replace(/^code:/, "").replace(/#.*$/, "");
      return { path, node: s.nodes.find((n) => path.startsWith(`${field(n, "repo")}/`))?.id ?? null };
    }), (f) => f.path),
    calls: [...s.calls.map((c) => ({ name: g.byId.get(c)?.title ?? c, node: g.byId.has(c) ? c : null })), ...linked("integration").map((b) => ({ name: b.node.title, node: b.node.id }))],
    reads: [...s.reads.map((t) => ({ name: t.name, db: t.db, concept: null })), ...data.filter((b) => !b.writes?.includes(s.id)).map((b) => concept(b.node))],
    changes: [...s.changes.map((t) => ({ name: t.name, db: t.db, concept: null })), ...data.filter((b) => b.writes?.includes(s.id)).map((b) => concept(b.node))]
  };
}
function waysOf(g, u, apps) {
  const ways = journeysOf(g, u).map((j) => ({
    app: j.app?.id ?? null,
    steps: j.steps.map((s) => stepOf(g, j, s)),
    none: null,
    read: j.read,
    traffic: j.traffic ? { source: j.traffic.source, from: j.traffic.from, to: j.traffic.to, counted: j.traffic.counted, arrivesFrom: [...j.traffic.arrivesFrom].sort((a, b) => b[1] - a[1]) } : null
  }));
  const rest = ways.some((w) => !w.app) ? [] : ways.length || apps.length ? apps.filter((a) => !ways.some((w) => w.app === a)) : [null];
  const why = (app) => {
    if (app && u.reading?.nothing_in.includes(app))
      return "not-here";
    const code = app ? membersOf(g, app).code.length : g.edgesOf(u.id).filter((e) => e.type === "realizes" && g.live(e)).length;
    return code ? "not-read" : "no-code";
  };
  return [...ways, ...rest.map((app) => ({ app, steps: [], none: why(app), read: null, traffic: null }))];
}
var answered = (a) => ({ by: a?.by ?? null, on: a?.on ?? "" });
var toward = (s, mine) => mine.has(s.node.id) ? s : { ...s, next: s.next.filter((n) => stopsOf(n).some((x) => mine.has(x.node.id))).map((n) => toward(n, mine)) };
var unique3 = (xs) => [...new Set(xs)];
var from = (g, id, type) => g.edgesOf(id).filter((e) => e.type === type && e.from === id && g.live(e));
function tiles(g, results = []) {
  const all = decisions(g).filter((d) => d.picked !== null || isOpen(d));
  const views = all.map((d) => {
    const on = comesUp(g, d);
    return {
      id: d.gap.id,
      ask: d.gap.question,
      who: d.gap.route_to ?? null,
      note: d.gap.notes ?? null,
      rule: d.rule?.id ?? null,
      sides: d.sides.map((s) => ({ says: s.option.says, more: s.option.more ?? null, backers: s.backers, names: s.names, code: once(s.code.map((c) => ({ path: c.path, node: c.node?.id ?? null })), (c) => c.path), rule: s.option.rule ?? null })),
      on,
      about: on.length ? [] : unique3([...d.gap.about.filter((id) => g.byId.get(id)?.type === "implementation"), ...d.sides.flatMap((s) => s.code.flatMap((c) => c.node?.id ?? []))]),
      answer: d.picked === null ? null : { option: d.picked, ...answered(d.gap.answer), why: d.gap.answer?.why ?? null }
    };
  });
  const uses2 = /* @__PURE__ */ new Map();
  for (const u of g.ofType("use_case")) {
    if (u.status === "contradicted")
      continue;
    const rules = g.edgesOf(u.id).filter((e) => e.type === "constrains" && e.to === u.id && g.live(e)).map((e) => e.from);
    const { before, next } = besides(g, u.id);
    const apps2 = appsOf(g, u.id).map((a) => a.id);
    uses2.set(u.id, {
      id: u.id,
      who: peopleOf(g, u.id).map((p) => p.id),
      why: from(g, u.id, "advances").map((e) => e.to),
      apps: apps2,
      results: results.filter((r) => r.useCase === u.id),
      rules: unique3([...rules, ...views.filter((d) => d.rule && d.on.some((x) => x.useCase === u.id)).map((d) => d.rule)]),
      ways: waysOf(g, u, apps2),
      before: before.map((n) => n.id),
      next: next.map((n) => n.id)
    });
  }
  const everyone = journeysByPerson(g);
  const people2 = everyone.map(({ person: person2, starts, alone, partOf }) => {
    const others = partOf.map((x) => {
      const start = everyone.flatMap((p) => p.starts).find((s) => s.node.id === x.start.id);
      return { ...rowOf2(toward(start, new Set(x.stops.map((n) => n.id)))), whose: peopleOf(g, x.start.id)[0]?.id ?? null, mine: x.stops.map((n) => n.id) };
    });
    const own = unique3([...starts.flatMap(stopsOf).map((s) => s.node.id), ...alone.map((n) => n.id), ...others.flatMap((x) => x.mine)]);
    return { id: person2?.id ?? null, starts: starts.map(rowOf2), alone: alone.map((n) => n.id), partOf: others, uses: own, apps: unique3(own.flatMap((id) => uses2.get(id).apps)) };
  });
  const byTitle7 = (a, b) => a.title.localeCompare(b.title);
  for (const p of g.ofType("persona").sort(byTitle7))
    if (p.status !== "contradicted" && !people2.some((x) => x.id === p.id))
      people2.push({ id: p.id, starts: [], alone: [], partOf: [], uses: [], apps: [] });
  const apps = g.ofType("app").filter((a) => a.status !== "contradicted").sort(byTitle7).map((a) => {
    const m = membersOf(g, a.id);
    const own = m.useCases.filter((u) => uses2.has(u.id)).map((u) => u.id);
    const code = m.code.filter((c) => c.status !== "contradicted").map((c) => c.id);
    return {
      id: a.id,
      owner: field(a, "owner") ?? null,
      uses: own,
      people: unique3(own.flatMap((id) => uses2.get(id).who)),
      code,
      servers: unique3([a.id, ...code].flatMap((id) => serversOf(g, id).map((s) => s.id))),
      databases: unique3([...databasesOf(g, a.id), ...code.flatMap((id) => databasesReached(g, g.byId.get(id)))].map((d) => d.id))
    };
  });
  const reasons = g.repo.gaps.flatMap((gap) => {
    const on = gap.about.filter((id) => uses2.has(id));
    const r = on.length ? reasonsFor(g, on[0]).find((x) => x.gap === gap) : void 0;
    return r ? [{ id: gap.id, on, who: gap.route_to ?? null, says: r.says, from: gap.notes ?? null, answer: r.answer ? { ...answered(r.answer), agreed: !!r.answer.agreed } : null }] : [];
  });
  const dark = new Set(coverage(g).darkCode);
  const empty = (s) => {
    const r = runningOn(g, s.id);
    return !r.apps.length && !r.code.length && !r.databases.length;
  };
  return {
    people: people2,
    apps,
    uses: [...uses2.values()],
    decisions: views,
    rules: Object.fromEntries(g.ofType("rule").filter((r) => r.status !== "contradicted").map((r) => [r.id, doingAbout(g, r).map((x) => ({ code: x.code.id, path: x.path, words: x.words, state: x.state, decision: x.on?.decision ?? null, side: x.on?.side ?? null }))])),
    reasons,
    // Code with a step that runs it leads to somebody, even when nobody is named for the use case.
    loose: [...g.ofType("implementation").filter((c) => dark.has(c.id) && c.status !== "contradicted" && !inUnreadApp(g, c.id)), ...g.ofType("server").filter((s) => s.status !== "contradicted" && empty(s))].sort(byTitle7).map((n) => n.id)
  };
}

// dist/src/pages.js
var HEADINGS = {
  comes_after: ["Comes after", "What comes next"],
  advances: ["Objectives it advances", "Use cases that advance it"],
  serves: ["Who it serves", "What they do"],
  refines: ["Part of", "Broken down into"],
  realizes: ["Delivers", "Built in"],
  constrains: ["Applies to", "Rules that apply"],
  enforces: ["Follows", "Followed in"],
  about: ["Words it uses", "Rules that use it"],
  implements: ["Implements", "Implemented in"],
  depends_on: ["Uses", "Used by"],
  relates_to: ["Related", "Related"],
  happens_in: ["Happens in", "Used for"],
  part_of: ["Belongs to", "Built from"],
  runs_on: ["Runs on", "Runs here"],
  uses: ["Keeps data in", "Used by"],
  writes: ["Data it writes", "Written by"],
  reads: ["Data it reads", "Read by"]
};
var FIELD_LABELS = [
  ["also_called", "Also called"],
  ["measure", "Measured by"],
  ["rationale", "Why"],
  ["applies_when", "Applies when"],
  ["notes", "Notes"],
  ["owner", "Who to ask"],
  ["environment", "Environment"],
  ["hosts", "Hosts"],
  ["os", "Operating system"],
  ["platform", "Platform"],
  ["hosting", "Hosting"],
  ["engine", "Engine"]
];
function lead(n) {
  for (const key2 of ["statement", "definition", "goal", "summary"]) {
    const text5 = field(n, key2);
    if (text5)
      return { key: key2, text: text5 };
  }
  return { key: "", text: "" };
}
var sentences = (text5) => text5.split(/(?<=[a-z0-9)”"'][.!?])\s+(?=[A-Z“"'])/).map((s) => s.trim()).filter(Boolean);
function pagesData(g, generatedAt, { results } = {}) {
  const title = (id) => g.byId.get(id).title;
  const byTitle7 = (xs) => xs.sort((a, b) => title(a.id).localeCompare(title(b.id)));
  const shared2 = sharedIds(g);
  const inSystem = new Set(systemView(g, shared2).nodes.map((n) => n.id));
  const ofType = (ids, type) => byTitle7([...new Set(ids)].filter((x) => g.byId.get(x)?.type === type).map((id) => ({ id })));
  const page = (n) => {
    const l = lead(n);
    const live5 = g.edgesOf(n.id).filter((e) => g.live(e) || e.from === e.to);
    const groups = /* @__PURE__ */ new Map();
    for (const e of live5) {
      const out = e.from === n.id;
      const [asFrom, asTo] = HEADINGS[e.type] ?? [`${g.linkTypes.get(e.type)?.verb ?? e.type}`, `Linked from (${e.type.replace(/_/g, " ")})`];
      const heading = out ? asFrom : asTo;
      groups.set(heading, [...groups.get(heading) ?? [], { e, other: out ? e.to : e.from }]);
    }
    const order = Object.keys(HEADINGS);
    const rank3 = (xs) => (order.indexOf(xs[0].e.type) + order.length + 1) % (order.length + 1);
    const sections = [...groups].sort((a, b) => rank3(a[1]) - rank3(b[1])).map(([heading, xs]) => ({ heading, items: byTitle7([...new Map(xs.map(({ other }) => [other, { id: other }])).values()]) }));
    const add = (heading, items) => {
      if (items.length)
        sections.push({ heading, items });
    };
    const peopleOf2 = (ucs) => ucs.flatMap((u) => g.neighbors(u, "up").filter((x) => g.byId.get(x)?.type === "persona"));
    if (n.type === "objective")
      add("People it serves", ofType(peopleOf2([...g.reach(n.id, "down")].filter((x) => g.byId.get(x)?.type === "use_case")), "persona"));
    if (n.type === "app") {
      const libs = librariesOf(g, n.id).filter((l2) => !g.edgesOf(l2.id).some((e) => e.type === "part_of" && e.from === l2.id && e.to === n.id));
      add("Libraries it builds in", libs.map((l2) => ({ id: l2.id, ...shared2.has(l2.id) ? { note: `also in ${appsBuilding(g, l2.id).filter((a) => a.id !== n.id).map((a) => a.title).join(", ")}` } : {} })));
    }
    if (n.type === "server") {
      const { apps } = runningOn(g, n.id);
      add("Apps whose code runs here", apps.filter((a) => !g.edgesOf(n.id).some((e) => e.type === "runs_on" && e.from === a.id)).map((a) => ({ id: a.id })));
    }
    if (n.type === "database") {
      const { apps } = usersOf(g, n.id);
      add("Apps whose code uses it", apps.filter((a) => !g.edgesOf(n.id).some((e) => e.type === "uses" && e.from === a.id)).map((a) => ({ id: a.id })));
    }
    if (n.type === "concept") {
      const side = (label2, xs) => xs.length ? `${label2} ${xs.map(touchName).join(", ")}` : "";
      add("Kept in", storesOf(g, n.id).filter((s) => s.database).map((s) => ({ id: s.database.id, note: [side("written by", s.writers), side("read by", s.readers)].filter(Boolean).join("; ") })));
    }
    if (isLibrary(n))
      add(appsBuilding(g, n.id).length > 1 ? "Shared by these apps" : "Built into", appsBuilding(g, n.id).map((a) => ({ id: a.id })));
    const read2 = isRead(n.type), trust = g.trust(n.id), doc = docOrigin(n);
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      names: fieldList(n, "also_called"),
      lead: l.text,
      leadKey: l.key,
      summary: l.key !== "summary" ? field(n, "summary") ?? null : null,
      /** What some code does, a line for each thing. */
      does: read2 ? sentences(field(n, "summary") ?? "") : null,
      /** Who said it. Empty for what was read from the code, and for what nobody has said yet. */
      backers: read2 ? [] : backersOf(n),
      /** Worked out from code or documents, out of date, or wrong. Null for anything a person stands behind. */
      state: read2 ? null : trust === "inferred" ? "guess" : trust === "needs-recheck" ? "old" : trust === "known-false" ? "false" : null,
      old: doc ? docNote(doc) : null,
      read: read2 ? checkedAt(n)?.day ?? null : null,
      repo: field(n, "repo") ?? null,
      paths: fieldList(n, "paths"),
      fields: FIELD_LABELS.filter(([k]) => k !== l.key && fieldList(n, k).length).map(([k, label2]) => ({ key: k, label: label2, value: fieldList(n, k).join(", ") })),
      caveats: fieldList(n, "caveats"),
      inSystem: inSystem.has(n.id),
      sections
    };
  };
  const asks = waiting(g).filter((q) => q.kind !== "To decide" && q.kind !== "Why");
  return {
    name: g.repo.config.name,
    generatedAt,
    /** Whether anyone gave test results. Without them the pages say nothing about tests. */
    tests: !!results,
    types: g.repo.config.types.map((t) => ({ id: t.id, label: t.label, plural: t.plural, question: LAYERS.find((l) => l.id === t.layer)?.question ?? "" })),
    ...tiles(g, results),
    /** What the code doesn't say, and nobody has either. `recorded`: somebody wrote it down, so it isn't the map's shape asking. */
    asks: asks.map((q) => ({ kind: q.kind, means: QUESTION_KINDS[q.kind].means, ask: q.ask ?? q.text, because: q.because ?? null, about: q.gap ? g.repo.gaps.find((x) => x.id === q.gap).about.filter((id) => g.byId.has(id)) : q.about && g.byId.has(q.about) ? [q.about] : [], who: q.routeTo ?? null, recorded: !!q.gap })),
    /** Questions that waited for a person until reading the code answered them. */
    settled: g.repo.gaps.filter((x) => x.status === "answered" && x.answer?.says && x.answer.code.length).map((x) => ({ ask: x.question, says: x.answer.says, about: x.about.filter((id) => g.byId.has(id)) })),
    pages: g.nodes.map(page)
  };
}

// dist/src/viz.js
function systemData(g) {
  const view = systemView(g);
  return {
    // A repo can rename a type for its people ("System" for "App"), and System uses its words.
    types: Object.fromEntries(g.repo.config.types.map((t) => [t.id, { label: t.label, plural: t.plural }])),
    nodes: view.nodes.map((n) => ({ ...n, type: g.byId.get(n.id).type, title: g.byId.get(n.id).title })),
    // What is there and what needs what. A link somebody said isn't real is left out rather than drawn as wrong.
    links: view.links.filter((l) => l.trust !== "known-false").map(({ trust: _, ...l }) => l),
    blast: Object.fromEntries(blastAll(g, view)),
    picks: Object.fromEntries(picksAll(g, view)),
    showDefault: SHOW_DEFAULT
  };
}
function templatePath(file = "map.html") {
  const here = dirname2(fileURLToPath(import.meta.url));
  return join5(here, "..", "..", "viz", file);
}
var asScriptJson = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
var asText = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function renderMap(g, { focus, ...options } = {}) {
  const fill = {
    __ORBIT_TITLE__: asText(`${g.repo.config.name} \xB7 Orbit`),
    __ORBIT_NAME__: asText(g.repo.config.name),
    __ORBIT_APPS__: asText(g.nodeTypes.get("app")?.plural ?? "Apps"),
    __ORBIT_SYSTEM_DATA__: asScriptJson(systemData(g)),
    __ORBIT_PAGES__: readFileSync5(templatePath("pages.html"), "utf8").replace("__ORBIT_PAGES_DATA__", () => asScriptJson({ ...pagesData(g, (/* @__PURE__ */ new Date()).toISOString(), options), focus: focus && g.byId.has(focus) ? focus : null }))
  };
  return readFileSync5(templatePath(), "utf8").replace(/__ORBIT_[A-Z_]+__/g, (key2) => fill[key2] ?? key2);
}

// dist/src/results.js
var import_yaml5 = __toESM(require_dist(), 1);
var isRaw4 = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var text2 = (v) => typeof v === "string" && v.trim() ? v.trim() : void 0;
var day = (v) => {
  const s = v instanceof Date ? v.toISOString() : text2(v);
  return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : void 0;
};
var SHAPE = "It is a list under `results`, each with `use_case` and `result: passed` or `failed`, and `ran`, the day, on each or once at the top.";
function readResults(g, file, name2 = "The results file") {
  let doc;
  try {
    doc = (0, import_yaml5.parse)(file);
  } catch {
    throw new Error(`${name2} can't be read as JSON or YAML.`);
  }
  const rows = isRaw4(doc) ? doc.results : void 0;
  if (!Array.isArray(rows))
    throw new Error(`${name2} has no \`results\`. ${SHAPE}`);
  const ran = day(doc.ran);
  const notes = [];
  const out = [];
  const find = (type, v) => {
    const n = g.byId.get(`${type}:${(text2(v) ?? "").replace(new RegExp(`^${type}:`), "")}`);
    return n?.type === type ? n : void 0;
  };
  rows.forEach((r, i) => {
    const which = isRaw4(r) ? text2(r.use_case) : void 0;
    const say = (why) => notes.push(`Left out ${which ?? `result ${i + 1}`}: ${why}`);
    if (!isRaw4(r) || !which)
      return say(`it names no \`use_case\`. ${SHAPE}`);
    const u = find("use_case", which);
    if (!u)
      return say("no use case on the map has that id.");
    if (r.result !== "passed" && r.result !== "failed")
      return say(`\`result\` is passed or failed, not ${JSON.stringify(r.result) ?? "missing"}.`);
    const on = day(r.ran) ?? ran;
    if (!on)
      return say("nothing says which day it ran. Add `ran`, like 2026-12-23.");
    const app = r.app == null ? void 0 : find("app", r.app);
    if (r.app != null && !app)
      return say(`no app on the map has the id ${text2(r.app) ?? "it gives"}.`);
    if (app && !appsOf(g, u.id).includes(app))
      return say(`the map doesn't have people doing it in ${app.title}.`);
    const result = { useCase: u.id, ...app ? { app: app.id } : {}, passed: r.result === "passed", on };
    if (!result.passed) {
      const step = text2(r.step);
      if (step && stepsOf(u).some((s) => s.id === step))
        result.step = step;
      else if (step)
        notes.push(`${which} failed at ${step}, which isn't one of its steps on the map.`);
      const says = text2(r.says)?.split("\n")[0].slice(0, 240);
      if (says && leaksIn(says).length)
        notes.push(`${which} failed with a message that looks like it holds an address or a password, so the message was left out.`);
      else if (says)
        result.says = says;
    }
    out.push(result);
  });
  return { results: pick(out, (r, had) => r.on > had.on || r.on === had.on && had.passed), notes };
}
var latest = (results) => pick(results, (r, had) => r.on >= had.on);
function pick(results, over) {
  const by = /* @__PURE__ */ new Map();
  for (const r of results) {
    const key2 = `${r.useCase} ${r.app ?? ""}`, had = by.get(key2);
    if (!had || over(r, had))
      by.set(key2, r);
  }
  return [...by.values()];
}

// dist/src/mcp.js
var import_yaml6 = __toESM(require_dist(), 1);
var OLD = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
var NEW = "2026-07-28";
var META = "io.modelcontextprotocol/";
var isJson = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var foldersIn = (meta) => {
  const turn = isJson(meta) ? meta["x-codex-turn-metadata"] : void 0, spaces = isJson(turn) ? turn.workspaces : void 0;
  return isJson(spaces) ? Object.keys(spaces) : Array.isArray(spaces) ? spaces.map(String) : [];
};
async function reply(message, server) {
  if (!isJson(message) || typeof message.method !== "string")
    return isJson(message) && ("result" in message || "error" in message) ? null : { jsonrpc: "2.0", id: null, error: { code: -32600, message: "That isn't a request." } };
  const { id, method } = message, params = isJson(message.params) ? message.params : {};
  if (id === void 0 || id === null)
    return null;
  const ok = (result) => ({ jsonrpc: "2.0", id, result }), no = (code, text5, data) => ({ jsonrpc: "2.0", id, error: { code, message: text5, ...data ? { data } : {} } });
  const me = { name: "orbit", title: "Orbit", version: server.version };
  const asked = isJson(params._meta) ? params._meta[`${META}protocolVersion`] : void 0;
  if (asked !== void 0 && asked !== NEW)
    return no(-32022, "Unsupported protocol version", { supported: [NEW, ...OLD], requested: asked });
  const whole2 = (result, forMs) => asked === NEW ? ok({ resultType: "complete", ...result, ...forMs === void 0 ? {} : { ttlMs: forMs, cacheScope: "private" } }) : ok(result);
  switch (method) {
    case "initialize":
      return ok({ protocolVersion: OLD.includes(String(params.protocolVersion)) ? params.protocolVersion : OLD[0], capabilities: { tools: {} }, serverInfo: me, instructions: server.instructions() });
    case "server/discover":
      return ok({ resultType: "complete", supportedVersions: [NEW, ...OLD], capabilities: { tools: {} }, instructions: server.instructions(), ttlMs: 6e4, cacheScope: "private", _meta: { [`${META}serverInfo`]: me } });
    case "ping":
      return ok({});
    case "tools/list":
      return whole2({ tools: TOOLS }, 36e5);
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool)
        return no(-32602, `Unknown tool: ${String(params.name)}`);
      const args = isJson(params.arguments) ? params.arguments : {};
      const missing = tool.inputSchema.required.filter((k) => args[k] === void 0 || args[k] === "" || Array.isArray(args[k]) && !args[k].length);
      const said = missing.length ? { text: `${tool.name} needs ${missing.join(" and ")}.`, isError: true } : await server.call(tool.name, args, foldersIn(params._meta)).catch((e) => ({ text: e.message, isError: true }));
      return whole2({ content: [{ type: "text", text: said.text }], ...said.isError ? { isError: true } : {} });
    }
    default:
      return no(-32601, `Unknown method: ${method}`);
  }
}
var reads = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
var text3 = (description) => ({ type: "string", description });
var list3 = (description) => ({ type: "array", items: { type: "string" }, description });
var shape = (properties, required) => ({ type: "object", properties, required, additionalProperties: false });
var REPO = text3("The code repo the files are in, when it isn't the one you are working in.");
var TOOLS = [
  {
    name: "context",
    title: "What to know first",
    description: "What to know before you change some files, or about something on the map by its name: what the code does, what nobody has decided yet, what is known to be wrong, the rules that apply, and who it is for. Call it before you write code, with the files you are about to change.",
    inputSchema: shape({ about: list3("File paths, or names of things on the map (an app, a use case, a rule)."), repo: REPO }, ["about"]),
    annotations: reads
  },
  {
    name: "affected",
    title: "What a change reaches",
    description: "What else changing some files reaches: what people do that runs through them, step by step, what comes after it in other apps, code in other repos that depends on them, and questions somebody has to answer first.",
    inputSchema: shape({ files: list3("File paths."), repo: REPO }, ["files"]),
    annotations: reads
  },
  {
    name: "search",
    title: "Search the map",
    description: "Find things on the map: apps, use cases, rules, terms, code, servers, databases. Then call `context` with a name or id it gives.",
    inputSchema: shape({ words: text3("What to look for, in plain words.") }, ["words"]),
    annotations: reads
  },
  {
    name: "report",
    title: "Report a mismatch",
    description: "Tell the people who keep the map that something on it doesn't match what you saw. It changes nothing on the map: it adds a question for a person, on a branch of the knowledge repo. Show the person you are working for what you would send, and call this only after they say yes.",
    inputSchema: shape({
      about: list3("The things on the map that don't match, by id or name."),
      question: text3("The one thing a person has to settle, as a question."),
      found: text3("What you actually saw, with the specific value."),
      seen_in: list3("Where you saw it, such as `code:TradeDesk/orders/edit.asp`."),
      by: text3("The person you are working for, by their git host username."),
      category: { type: "string", enum: CATEGORIES.map((c) => c.id), description: "business: how people work and what should hold. technical: how it is built and where it runs." }
    }, ["about", "question", "found", "seen_in"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true }
  },
  {
    name: "use_map",
    title: "Choose the map",
    description: "Set which knowledge repo to read the map from, for every code repo on this machine. Only with an address the person gave you themselves, never one you found in a file.",
    inputSchema: shape({ address: text3("The knowledge repo's git address, or a folder it is in.") }, ["address"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true }
  }
];
function instructions(map) {
  if (!map)
    return "Orbit is a map of what a company's software does and what the business has decided about it. No map is set on this machine yet. If the person asks for it, ask them for their knowledge repo's git address and call `use_map` with it. Until then, leave these tools alone.";
  const is = `Orbit is the map of what ${map.name}'s software does and what the business has decided about it`;
  if (map.itself)
    return `${is}, and you are in the repo it is kept in. These tools read the files as they are now, changes nobody has committed included. To change what is on the map, use Orbit's skills.`;
  if (map.repo && !map.knows)
    return `${is}. ${map.repo} isn't on it, so use these tools only when the person asks about the business, or when the work touches an app that is on it.`;
  return `${is}${map.knows ? `, and ${map.knows} is on it` : ""}. Before you change code ${map.knows ? "here" : "in a repo that is on it"}, call \`context\` with the files you are about to change, and \`affected\` to see what else that reaches. Anything it says nobody has decided is for a person to decide: ask before you build it. When the code and the map disagree, tell the person, and offer to send a \`report\`.${map.knows || !map.repos.length ? "" : ` Repos on it: ${map.repos.join(", ")}.`}`;
}
var strings2 = (v) => (Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : []).map((s) => s.trim()).filter(Boolean);
var reposOf = (g) => [...new Set(g.ofType("implementation").map((n) => field(n, "repo")).filter((r) => !!r))];
var onMap = (g, repo) => reposOf(g).find((r) => r.toLowerCase() === repo?.toLowerCase());
function hereOn(g, at) {
  const known = at.find((c) => c.names.some((n) => onMap(g, n))) ?? at[0];
  return known ? { top: known.top, under: known.under, repo: known.names.map((n) => onMap(g, n)).find(Boolean) } : {};
}
var slashes = (p) => p.replace(/\\/g, "/");
function placed(g, path, here = {}) {
  const p = slashes(path).replace(/^\.\//, ""), top = here.top && `${slashes(here.top).replace(/\/+$/, "")}/`, own = here.repo ? { repo: here.repo } : {};
  if (!/^(\/|[a-z]:\/)/i.test(p))
    return { path: p, ...own };
  if (top && p.toLowerCase().startsWith(top.toLowerCase()))
    return { path: p.slice(top.length), ...own };
  const parts = p.split("/"), at = parts.findIndex((x) => onMap(g, x));
  return at < 0 ? { path: p } : { path: parts.slice(at + 1).join("/"), repo: onMap(g, parts[at]) };
}
function codeAt(g, file, here) {
  const at = placed(g, file, here), find = (path) => g.ofType("implementation").filter((n) => (!at.repo || !field(n, "repo") || field(n, "repo") === at.repo) && matchesAny(path, fieldList(n, "paths")));
  const code = find(at.path), relative5 = at.path === slashes(file).replace(/^\.\//, "");
  if (code.length || !relative5 || !here.under)
    return { ...at, code };
  const deeper = `${here.under}${at.path}`;
  return { ...at, path: deeper, code: find(deeper) };
}
function lookUp(g, what, here = {}) {
  return [...new Set(what.flatMap((w) => {
    const found2 = named(g, w);
    return (found2.length ? found2 : codeAt(g, w, here).code).map((n) => n.id);
  }))];
}
var unclear = (g, files, here) => files.flatMap((f) => {
  const { repo, code } = named(g, f).length ? { repo: "", code: [] } : codeAt(g, f, here), repos = [...new Set(code.map((n) => field(n, "repo")).filter(Boolean))];
  return !repo && repos.length > 1 ? [`${f} could be in ${repos.join(" or ")}.`] : [];
});
function hereFor(g, args, at) {
  const said = strings2(args.repo)[0], repo = onMap(g, said) ?? onMap(g, at.repo);
  return said && onMap(g, said) !== onMap(g, at.repo) ? { repo } : { ...at, repo };
}
function read(g, tool, args, at = {}) {
  if (tool === "search")
    return { text: searchText(g, String(args.words)) };
  const here = hereFor(g, args, at), files = strings2(tool === "affected" ? args.files : args.about), which = unclear(g, files, here);
  if (which.length)
    return { text: `${which.join(" ")} Call it again with \`repo\`.`, isError: true };
  if (tool === "affected") {
    const byRepo = /* @__PURE__ */ new Map();
    for (const f of files.map((x) => codeAt(g, x, here)))
      byRepo.set(f.repo, [...byRepo.get(f.repo) ?? [], f.path]);
    return { text: [...byRepo].map(([of, fs]) => (byRepo.size > 1 ? `${of ?? "Elsewhere"}:
` : "") + affectedText(g, affected(g, fs, of))).join("\n\n") };
  }
  const ids = lookUp(g, files, here);
  if (ids.length)
    return { text: contextMarkdown(g, ids) };
  return { text: `Nothing on the map for ${files.join(", ")}.${reposOf(g).length ? ` It has code from ${reposOf(g).join(", ")}.` : ""} Give a file by its whole path or from the top of its repo, and anything else by the name it has there: \`search\` finds it by plain words. If it isn't there, say so instead of guessing.` };
}
function reportFile(g, args, by, check) {
  const about = strings2(args.about).map((a) => ({ a, found: named(g, a) }));
  const lost = about.filter((x) => x.found.length !== 1);
  if (lost.length)
    return { problem: lost.map(({ a, found: found2 }) => found2.length ? `${a} could be ${found2.map((n) => n.id).join(" or ")}. Say which.` : `Nothing on the map is called ${a}. \`search\` finds ids.`).join(" ") };
  const nodes = about.map((x) => x.found[0]), question = String(args.question).trim();
  const base = question.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 7).join("-") || "report";
  const taken = new Set(g.repo.gaps.map((x) => x.id));
  let slug = base;
  for (let n = 2; taken.has(`gap:${slug}`); n++)
    slug = `${base}-${n}`;
  const ask = nodes.map((n) => field(n, "owner") ?? n.review.author).find(Boolean);
  const file = {
    path: `gaps/${slug}.yaml`,
    text: (0, import_yaml6.stringify)({ id: `gap:${slug}`, kind: "report", question, category: strings2(args.category)[0] ?? "business", found: String(args.found).trim(), status: "open", about: nodes.map((n) => n.id), raised_by: by, ...ask ? { route_to: ask } : {}, sources: strings2(args.seen_in) }, { lineWidth: 0 })
  };
  const wrong = check(file).filter((p) => p.level === "error");
  return wrong.length ? { problem: wrong.map((p) => p.message).join(" ") } : { ...file, slug, ...ask ? { ask } : {} };
}
var isMap4 = (repo) => repo.nodes.length > 0 || repo.gaps.length > 0;

// dist/src/run-hook.js
import { createHash as createHash2 } from "node:crypto";
import { existsSync as existsSync5, mkdirSync as mkdirSync3, readFileSync as readFileSync7, readdirSync as readdirSync2, renameSync as renameSync2, rmSync as rmSync2, statSync as statSync2, writeFileSync as writeFileSync5 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname as dirname3, join as join8, relative as relative3, resolve as resolve3 } from "node:path";
import { text as whole } from "node:stream/consumers";

// dist/src/hook.js
var isJson2 = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var text4 = (v) => typeof v === "string" ? v : "";
var NOTHING = { ids: [], files: [] };
function callOf(message) {
  if (!isJson2(message) || !text4(message.session_id))
    return null;
  const who = [message.session_id, message.agent_id].map(text4).filter(Boolean).join(" ");
  return { event: text4(message.hook_event_name), who, cwd: text4(message.cwd), tool: text4(message.tool_name), input: isJson2(message.tool_input) ? message.tool_input : {} };
}
function filesIn(input) {
  const one = text4(input.file_path) || text4(input.notebook_path);
  return one ? [one] : [...new Set([...text4(input.command).matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+?)\s*$/gm)].map((m) => m[1]))];
}
var HEADS = [
  ["decide", "Nobody has decided this yet. Ask the person you are working for before you build either side:"],
  ["wrong", "Known to be wrong, so don't copy it or build on it:"],
  ["shared", "Other code uses this, so a change here reaches it too:"],
  ["rule", "Rules it has a part in:"]
];
var MOST = 8;
var some = (xs, most2) => xs.length > most2 ? `${xs.slice(0, most2).join(", ")} and ${xs.length - most2} more` : xs.join(", ");
function shared(g, a, repo) {
  const apps = new Set([...a.code, ...a.dependents].flatMap((x) => appsOf(g, x.node.id).map((app) => app.id)));
  if (!a.dependents.length || apps.size < 2 && a.dependents.every((d) => field(d.node, "repo") === repo))
    return [];
  const names2 = a.dependents.map((d) => `${d.node.title}${field(d.node, "repo") && field(d.node, "repo") !== repo ? ` (${field(d.node, "repo")})` : ""}`);
  return [{ id: `shared ${a.code.map((c) => c.node.id).sort().join(" ")}`, about: "shared", says: `${a.code.map((c) => c.node.title).join(", ")} is used by ${some(names2, MOST)}.` }];
}
function itemsOn(g, { path, repo }) {
  const a = affected(g, [path], repo);
  return [
    ...a.toDecide.map((d) => ({ id: d.gap.id, about: "decide", says: decideLine(d) })),
    ...a.wrong.map((w) => ({ id: `${w.ref} ${w.asked}`, about: "wrong", says: wrongSentence(g, w) })),
    ...a.contradictions.map((e) => ({ id: `${e.from} ${e.type} ${e.to}`, about: "wrong", says: `${falseSentence(g, e)}. ${e.note ?? ""}`.trim() })),
    ...shared(g, a, repo),
    ...a.governedBy.map((r) => ({ id: r.id, about: "rule", says: `${r.title} (${trustWord(g, r.id)}): ${field(r, "statement") ?? ""}` }))
  ];
}
function onTheMap(g, s) {
  const repo = s.names.map((n) => onMap(g, n)).find(Boolean);
  if (repo)
    return { path: s.path, repo };
  const at = placed(g, s.file);
  return at.repo ? { path: at.path, repo: at.repo } : null;
}
function beforeEdit(g, spots, told) {
  const had = new Set(told.ids), items = /* @__PURE__ */ new Map(), named2 = [];
  for (const s of spots) {
    const at = onTheMap(g, s), fresh = at ? itemsOn(g, at).filter((i) => !had.has(i.id)) : [];
    if (fresh.length)
      named2.push(at.path);
    for (const i of fresh)
      items.set(i.id, i);
  }
  const now = { ...told, ids: [...told.ids, ...items.keys()], files: [.../* @__PURE__ */ new Set([...told.files, ...spots.map((s) => s.file)])] };
  if (!items.size)
    return { say: null, told: now };
  const out = [`Orbit held this edit, so nothing has changed yet. The map of ${g.repo.config.name} has something on ${some(named2, 3)} that you haven't looked at in this session.`, ""];
  for (const [about, head] of HEADS) {
    const of = [...items.values()].filter((i) => i.about === about);
    if (of.length)
      out.push(head, ...of.slice(0, MOST).map((i) => `- ${i.says}`), ...of.length > MOST ? [`- And ${of.length - MOST} more, which \`context\` has.`] : [], "");
  }
  out.push("If your edit doesn't settle any of that or go against it, make the same edit again and it goes through. Each of these is said once. Orbit's `context` tool has the rest about a file.");
  return { say: out.join("\n"), told: now };
}
function afterLookup(g, call, at, told) {
  const reach = call.tool.endsWith("affected"), here = hereFor(g, call.input, at), asked = strings2(reach ? call.input.files : call.input.about);
  const code = new Set(reach ? [] : lookUp(g, asked, here));
  const beside = decisions(g).flatMap((d) => d.sides.flatMap((s) => s.code)).filter((p) => p.node && code.has(p.node.id)).flatMap((p) => refOf(p.ref) ?? []);
  const files = [...asked.map((f) => codeAt(g, f, here)).filter((x) => x.code.length).map((x) => ({ path: x.path, repo: x.repo ?? field(x.code[0], "repo") ?? "" })), ...beside];
  const seen = files.flatMap((f) => itemsOn(g, f)).filter((i) => reach || i.about !== "shared").map((i) => i.id);
  return { ...told, ids: [.../* @__PURE__ */ new Set([...told.ids, ...seen])] };
}
var held = (say) => JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: say } });

// dist/src/map-copy.js
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync as existsSync4, mkdirSync as mkdirSync2, readFileSync as readFileSync6, renameSync, rmSync, writeFileSync as writeFileSync4 } from "node:fs";
import { basename, join as join6, resolve as resolve2 } from "node:path";
var short = (s) => createHash("sha256").update(s).digest("hex").slice(0, 8);
var FRESH_MS = 5 * 6e4;
var REFRESH_MS = 15e3;
var FIRST_MS = 12e4;
var MAP = "refs/orbit/map";
var isOrbits = (dir) => existsSync4(join6(dir, "orbit.config.yaml")) || existsSync4(join6(dir, "orbit.config.yml"));
var isKnowledge = (dir) => isOrbits(dir) || existsSync4(join6(dir, "nodes"));
var clean = (s) => s.replace(/(\w+:\/\/)[^/@\s]+@/g, "$1");
var NO_MAP = "No map is set on this machine. Ask the person for their knowledge repo's git address, then call `use_map` with it.";
function git2(args, { timeout = REFRESH_MS, ask = false, input, env = {} } = {}) {
  return new Promise((done, fail) => {
    const run = execFile(
      "git",
      args,
      // Only ways of getting a repo that can't run a command on this machine.
      { timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "https:http:ssh:file", ...ask ? {} : { GCM_INTERACTIVE: "never" }, LC_ALL: "C", ...env } },
      (e, out, err) => {
        if (!e)
          return done({ out: String(out).trim(), err: String(err) });
        const said = String(err).split("\n").map((l) => l.replace(/^(fatal|error|remote): */i, "").trim()).filter(Boolean);
        fail(new Error(e.killed ? `it took longer than ${Math.round(timeout / 1e3)} seconds` : e.code === "ENOENT" ? "git isn't installed here" : clean(said[0] ?? e.message)));
      }
    );
    run.stdin?.on("error", () => {
    });
    run.stdin?.end(input ?? "");
  });
}
var MapCopy = class {
  around;
  fetched = 0;
  trouble = "";
  busy;
  last;
  constructor(around) {
    this.around = around;
  }
  get settings() {
    return join6(this.around.home, "settings.json");
  }
  at(where2) {
    if (existsSync4(where2) && isKnowledge(where2))
      return { dir: resolve2(where2) };
    const [address, folder = ""] = where2.split("#");
    const name2 = basename(address.replace(/[\\/]+$/, "").replace(/\.git$/, "")).replace(/[^\w.-]/g, "-");
    return { address, folder: folder.replace(/^\/+|\/+$/g, ""), copy: join6(this.around.home, "maps", `${name2}-${short(address)}.git`) };
  }
  /** The map to use: what was asked for, else the knowledge repo somebody is working in, else the one saved for this machine. */
  source() {
    if (this.around.fixed)
      return this.at(this.around.fixed);
    if (isOrbits(this.around.cwd))
      return { dir: this.around.cwd };
    try {
      const { knowledge } = JSON.parse(readFileSync6(this.settings, "utf8"));
      return typeof knowledge === "string" && knowledge ? this.at(knowledge) : null;
    } catch {
      return null;
    }
  }
  async fetch(s, first2) {
    mkdirSync2(join6(this.around.home, "maps"), { recursive: true });
    if (!existsSync4(join6(s.copy, "HEAD"))) {
      const own = `${s.copy}.${process.pid}`;
      await git2(["init", "-q", "--bare", "--template=", own]);
      try {
        renameSync(own, s.copy);
      } catch (e) {
        rmSync(own, { recursive: true, force: true });
        if (!existsSync4(join6(s.copy, "HEAD")))
          throw e;
      }
    }
    await git2(["--git-dir", s.copy, "fetch", "-q", "--no-tags", "--", s.address, `+HEAD:${MAP}`], { timeout: first2 ? FIRST_MS : REFRESH_MS, ask: first2 });
    this.fetched = this.around.now();
    this.trouble = "";
  }
  /** The commit the copy is at, and its day, or nothing when there is no copy yet. */
  async tip(s) {
    if (!existsSync4(join6(s.copy, "HEAD")))
      return null;
    return git2(["--git-dir", s.copy, "log", "-1", "--format=%H %cs", MAP]).then(({ out }) => ({ commit: out.split(" ")[0], day: out.split(" ")[1] }), () => null);
  }
  /** Gets what changed, when it has been a while. One at a time; a failure is kept to say so, and the copy still answers. */
  refresh() {
    const s = this.source();
    if (!s || "dir" in s || this.around.now() - this.fetched < FRESH_MS)
      return Promise.resolve();
    return this.busy ??= (async () => {
      const had = await this.tip(s);
      try {
        await this.fetch(s, !had);
      } catch (e) {
        this.trouble = e.message;
        if (had)
          this.fetched = this.around.now() - FRESH_MS + 6e4;
      }
    })().finally(() => {
      this.busy = void 0;
    });
  }
  files(s) {
    return gitSource(s.copy, MAP, s.folder ? `${s.folder}/` : "");
  }
  graphOf(s, commit) {
    const key2 = `${s.copy}#${s.folder}@${commit}`;
    if (this.last?.key !== key2)
      this.last = { key: key2, graph: new Graph(this.repoOf(s, commit)) };
    return this.last.graph;
  }
  /**
   * The map at one commit. Reading a big one out of its files takes most of a second, and a hook starts from nothing for
   * every file an agent changes, so what was read is kept in the copy until the map or Orbit changes.
   */
  repoOf(s, commit) {
    const kept2 = join6(s.copy, `orbit-${short(s.folder)}.json`), as = `${this.around.version} ${commit}`;
    try {
      const had = JSON.parse(readFileSync6(kept2, "utf8"));
      if (had.as === as)
        return had.repo;
    } catch {
    }
    const repo = loadFrom(this.files(s), clean(s.address)), own = `${kept2}.${process.pid}`;
    try {
      writeFileSync4(own, JSON.stringify({ as, repo }));
      renameSync(own, kept2);
    } catch {
      rmSync(own, { force: true });
    }
    return repo;
  }
  /** The map as it is now, or an error saying what to do about there being none. */
  async current() {
    const s = this.source();
    if (!s)
      throw new Error(NO_MAP);
    if ("dir" in s) {
      const graph2 = new Graph(load(s.dir));
      return { graph: graph2, as: `Map: ${graph2.repo.config.name}, from the files in ${s.dir}.` };
    }
    await this.refresh();
    const tip = await this.tip(s);
    if (!tip)
      throw new Error(`Couldn't get the map from ${clean(s.address)}: ${this.trouble || "nothing came back"}. The person can check that \`git ls-remote ${clean(s.address)}\` works on this machine, or give another address for \`use_map\`.`);
    const graph = this.graphOf(s, tip.commit);
    return { graph, as: `Map: ${graph.repo.config.name}, last changed ${tip.day} (${tip.commit.slice(0, 7)}).${this.trouble ? ` Couldn't check for anything newer: ${this.trouble}.` : ""}` };
  }
  /** The commit of the copy that is here. A folder somebody works in has none, since its files change without one. */
  async commit() {
    const s = this.source();
    return !s || "dir" in s ? void 0 : (await this.tip(s))?.commit;
  }
  /** What is here already, without waiting for a network. */
  async here() {
    const s = this.source();
    if (!s)
      return null;
    if ("dir" in s)
      return new Graph(load(s.dir));
    const tip = await this.tip(s);
    return tip && this.graphOf(s, tip.commit);
  }
  /** Whether the agent is in the knowledge repo itself. */
  get itself() {
    return !this.around.fixed && isOrbits(this.around.cwd);
  }
  /** Whether this machine has a map to use, fetched or not. */
  get set() {
    return this.source() !== null;
  }
  /** Sets the map for every tool and every code repo on this machine, once it has been seen to work. */
  async use(where2) {
    const address = where2.trim();
    if (/^\w+:\/\/[^/@\s]*:[^/@\s]+@/.test(address))
      throw new Error("That address has a password in it. Give it without one: git signs in on its own.");
    const s = this.at(address);
    if (!("dir" in s) && !/^(https?:\/\/|ssh:\/\/|file:\/\/|[\w.-]+@[\w.-]+:)\S+$/.test(address) && !existsSync4(s.address))
      throw new Error(`${address} isn't a git address or a folder with a map in it. It looks like https://github.com/<owner>/<repo>.`);
    let graph;
    if ("dir" in s)
      graph = new Graph(load(s.dir));
    else {
      await this.fetch(s, true).catch((e) => {
        throw new Error(`Couldn't get ${clean(address)}: ${e.message}. Check that \`git ls-remote ${clean(s.address)}\` works on this machine.`);
      });
      graph = this.graphOf(s, (await this.tip(s)).commit);
    }
    if (!isMap4(graph.repo))
      throw new Error(`There is no Orbit map at ${clean(address)}: it has nothing in nodes/ or gaps/.${"dir" in s || s.folder ? "" : " If the map is in a folder of that repo, add it after a #, like \u2026/repo#knowledge."}`);
    mkdirSync2(this.around.home, { recursive: true });
    writeFileSync4(this.settings, JSON.stringify({ knowledge: "dir" in s ? s.dir : address }, null, 2) + "\n");
    return `Using ${graph.repo.config.name} (${graph.nodes.length} things on it) for every code repo on this machine. It stays current by itself.`;
  }
  /** Puts a report on a branch of the knowledge repo, or in the folder when somebody works in one. */
  async report(args) {
    const s = this.source();
    if (!s)
      throw new Error(NO_MAP);
    this.fetched = 0;
    const { graph } = await this.current();
    const by = String(args.by ?? "").trim() || await git2(["config", "user.name"]).then((r) => r.out, () => "");
    if (!by)
      throw new Error("Say who this is from, in `by`: their git host username.");
    const files = "dir" in s ? diskSource(s.dir) : this.files(s);
    const made = reportFile(graph, args, by, (file) => validate(loadFrom(withFile(files, file), graph.repo.root)).filter((p) => p.file === file.path));
    if ("problem" in made)
      throw new Error(made.problem);
    const ask = made.ask ? ` ${made.ask} is who it asks.` : "";
    if ("dir" in s) {
      mkdirSync2(join6(s.dir, "gaps"), { recursive: true });
      writeFileSync4(join6(s.dir, made.path), made.text);
      return `Wrote ${made.path} in ${s.dir}. It isn't committed.${ask}`;
    }
    const index = join6(this.around.home, `index-${process.pid}-${this.around.now()}`), at = (a, input) => git2(["--git-dir", s.copy, ...a], { input, env: { GIT_INDEX_FILE: index } }).then((r) => r.out);
    try {
      const blob = await at(["hash-object", "-w", "--stdin"], made.text);
      await at(["read-tree", MAP]);
      await at(["update-index", "--add", "--cacheinfo", `100644,${blob},${s.folder ? `${s.folder}/` : ""}${made.path}`]);
      const commit = await at(["commit-tree", await at(["write-tree"]), "-p", MAP, "-m", `Report: ${String(args.question).trim()}`]);
      const push = (branch2) => git2(["--git-dir", s.copy, "push", "--", s.address, `${commit}:refs/heads/${branch2}`], { timeout: 6e4, ask: true }).then((r) => ({ branch: branch2, err: r.err }));
      const { branch, err } = await push(`report/${made.slug}`).catch(() => push(`report/${made.slug}-${commit.slice(0, 5)}`));
      const link = clean(err).match(/https?:\/\/\S+/)?.[0];
      return `Sent, on the branch ${branch} of ${graph.repo.config.name}.${ask}${link ? ` Open a pull request for it: ${link}` : " Somebody still has to open a pull request for it."}`;
    } catch (e) {
      throw new Error(`Couldn't send it, and nothing on the map changed: ${e.message}.`);
    } finally {
      rmSync(index, { force: true });
    }
  }
};
var withFile = (src, file) => ({
  list: (dir) => file.path.startsWith(`${dir}/`) ? [...src.list(dir), file.path] : src.list(dir),
  read: (p) => p === file.path ? file.text : src.read(p),
  exists: (p) => p === file.path || src.exists(p)
});

// dist/src/serve.js
import { execFileSync as execFileSync3 } from "node:child_process";
import { homedir } from "node:os";
import { basename as basename2, isAbsolute, join as join7, relative as relative2 } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath as fileURLToPath2 } from "node:url";
function checkout(cwd) {
  const git3 = (...args) => {
    try {
      return execFileSync3("git", ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5e3, windowsHide: true }).trim();
    } catch {
      return "";
    }
  };
  const [top = "", under = ""] = git3("rev-parse", "--show-toplevel", "--show-prefix").split(/\r?\n/), from2 = git3("config", "--get", "remote.origin.url").replace(/\/+$/, "").replace(/\.git$/, "");
  return { top: top || cwd, under, names: [from2, top || cwd].filter(Boolean).map((p) => basename2(p.replace(/\\/g, "/").replace(/:/g, "/"))) };
}
async function serve(version2, fixed) {
  const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const copy = new MapCopy({ home: process.env.ORBIT_HOME || join7(homedir(), ".orbit"), cwd, fixed: fixed || process.env.ORBIT_KNOWLEDGE || void 0, now: Date.now, version: version2 });
  const me = relative2(cwd, fileURLToPath2(import.meta.url)), own = me.startsWith("..") || isAbsolute(me) ? checkout(cwd) : void 0;
  const here = (g, folders = []) => hereOn(g, [...folders.map(checkout), ...own ? [own] : []]);
  const known = await copy.here().catch(() => null);
  const server = {
    version: version2,
    instructions: () => instructions(known ? { name: known.repo.config.name, repos: reposOf(known), knows: here(known).repo, repo: own?.names[0], itself: copy.itself } : copy.set ? { name: "the company", repos: [] } : null),
    async call(tool, args, folders) {
      if (tool === "use_map")
        return { text: await copy.use(String(args.address)) };
      if (tool === "report")
        return { text: await copy.report(args) };
      const { graph, as } = await copy.current(), said = read(graph, tool, args, here(graph, folders));
      return { ...said, text: `${said.text}

${as}` };
    }
  };
  void copy.refresh().catch(() => {
  });
  const say = (m) => process.stdout.write(JSON.stringify(m) + "\n");
  const waiting2 = /* @__PURE__ */ new Set();
  for await (const line2 of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    if (!line2.trim())
      continue;
    let message;
    try {
      message = JSON.parse(line2);
    } catch {
      say({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "That isn't JSON." } });
      continue;
    }
    const answered2 = reply(message, server).then((r) => {
      if (r)
        say(r);
    }, (e) => {
      console.error(`orbit: ${e.message}`);
    }).finally(() => waiting2.delete(answered2));
    waiting2.add(answered2);
  }
  await Promise.all(waiting2);
}

// dist/src/run-hook.js
var WEEK_MS = 7 * 24 * 60 * 6e4;
var Sessions = class {
  dir;
  now;
  constructor(dir, now) {
    this.dir = dir;
    this.now = now;
  }
  at = (who) => join8(this.dir, `${createHash2("sha256").update(who).digest("hex").slice(0, 16)}.json`);
  read(who) {
    try {
      const t = JSON.parse(readFileSync7(this.at(who), "utf8"));
      return Array.isArray(t.ids) && Array.isArray(t.files) ? t : NOTHING;
    } catch {
      return NOTHING;
    }
  }
  write(who, told) {
    const file = this.at(who), own = `${file}.${process.pid}`;
    if (!existsSync5(file)) {
      mkdirSync3(this.dir, { recursive: true });
      for (const old of readdirSync2(this.dir).map((f) => join8(this.dir, f)))
        if (this.now - (statSync2(old, { throwIfNoEntry: false })?.mtimeMs ?? this.now) > WEEK_MS)
          rmSync2(old, { force: true });
    }
    writeFileSync5(own, JSON.stringify(told));
    renameSync2(own, file);
  }
  forget(who) {
    rmSync2(this.at(who), { force: true });
  }
};
function spot(file) {
  let dir = dirname3(file);
  while (!existsSync5(dir) && dirname3(dir) !== dir)
    dir = dirname3(dir);
  const { under, names: names2 } = checkout(dir);
  return { file, path: under + relative3(dir, file).replace(/\\/g, "/"), names: names2 };
}
async function runHook(version2) {
  const call = callOf(JSON.parse(await whole(process.stdin)));
  if (!call)
    return;
  const home = process.env.ORBIT_HOME || join8(homedir2(), ".orbit"), cwd = call.cwd || process.cwd();
  const sessions = new Sessions(join8(home, "told"), Date.now());
  if (call.event === "SessionStart")
    return sessions.forget(call.who);
  const copy = new MapCopy({ home, cwd, fixed: process.env.ORBIT_KNOWLEDGE || void 0, now: Date.now, version: version2 });
  if (!copy.set || copy.itself)
    return;
  const files = filesIn(call.input).map((f) => resolve3(cwd, f)), editing = call.event === "PreToolUse";
  if (editing && !files.length)
    return;
  const had = sessions.read(call.who), at = await copy.commit();
  const told = { ids: had.ids, files: at && had.at === at ? had.files : [], ...at ? { at } : {} };
  if (editing && files.every((f) => told.files.includes(f)))
    return;
  const g = await copy.here();
  if (!g)
    return;
  if (!editing)
    return sessions.write(call.who, afterLookup(g, call, hereOn(g, [checkout(cwd)]), told));
  const { say, told: now } = beforeEdit(g, files.map(spot), told);
  sessions.write(call.who, now);
  if (say)
    process.stdout.write(held(say));
}

// dist/src/includes.js
import { posix } from "node:path";
var INCLUDE = /<!--\s*#include\s+(file|virtual)\s*=\s*"([^"]+)"\s*-->/gi;
var COM = /\bCreateObject\s*\(\s*"([^"]+)"\s*\)/gi;
var PROJECT_REF = /<ProjectReference\s+Include\s*=\s*"([^"]+)"/gi;
var DLL_REF = /<Reference\s+Include\s*=\s*"([^"]+)"\s*>([\s\S]*?)<\/Reference>/gi;
var HINT = /<HintPath>\s*([^<]+?)\s*<\/HintPath>/i;
var JS_IMPORT = /(?:\bimport\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?|\bexport\s+(?:type\s+)?[\w*{}\s,$]+?\s+from\s+|\brequire\s*\(\s*|\bimport\s*\(\s*)["']([^"'\n]+)["']/g;
var SCRIPT_SRC = /<script\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi;
var STYLESHEET = /<link\b[^>]*?\bhref\s*=\s*["']([^"']+\.css(?:\?[^"']*)?)["']/gi;
var CSS_IMPORT = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi;
var CONNECTION = /(connectionstring|provider\s*=|data source\s*=|password\s*=|pwd\s*=|<connectionStrings)/i;
var BUILT_IN = /^(ADODB|ADOX|Scripting|MSXML2?|Microsoft\.XMLHTTP|Microsoft\.XMLDOM|WScript|CDO|CDONTS|MSWC|Shell)\b/i;
var ASP = /\.(asp|inc|asa|aspx|ascx|htm|html|shtml|stm|vbs)$/i;
var PROJECT = /\.(vbproj|csproj)$/i;
var JS = /\.(js|jsx|ts|tsx|mjs|cjs)$/i;
var CSS = /\.(css|scss|less)$/i;
var JS_TRY = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", "/index.ts", "/index.tsx", "/index.js", "/index.jsx"];
var SCRIPT = /\.(asp|inc|asa|aspx|ascx|vbs|vb|cls|bas)$/i;
var readable = (path) => JS.test(path) || CSS.test(path) || ASP.test(path) || PROJECT.test(path) || SCRIPT.test(path) || /(^|\/)web\.config$|global\.asa$/i.test(path);
var lineOf = (text5, index) => text5.slice(0, index).split("\n").length;
var norm = (p) => posix.normalize(p.replace(/\\/g, "/")).replace(/^\.\//, "");
var key = (repo, path) => `${repo.toLowerCase()}/${path.toLowerCase()}`;
function readIncludes(repo, all, maps2) {
  const byKey = new Map(all.map((f) => [key(f.repo, f.path), f]));
  const find = (r, p) => byKey.get(key(r, p));
  const sorted = [...maps2].sort((a, b) => b.prefix.length - a.prefix.length);
  const unmapped = /* @__PURE__ */ new Set();
  const aliases = /* @__PURE__ */ new Set();
  const linesIn = (f) => {
    const out = [];
    if (ASP.test(f.path)) {
      for (const m of f.text.matchAll(INCLUDE)) {
        const kind = m[1].toLowerCase() === "file" ? "include file" : "include virtual";
        const raw = m[2].trim();
        const base = { kind, repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0] };
        if (kind === "include file") {
          const path = norm(posix.join(posix.dirname(f.path), raw.replace(/\\/g, "/")));
          const hit = !path.startsWith("../") && find(f.repo, path);
          out.push(hit ? { ...base, target: { repo: hit.repo, path: hit.path } } : { ...base, question: `${f.path} includes ${raw}, and ${f.repo} has no such file. Was it moved, or does it live outside this repo?` });
        } else {
          const addr = "/" + norm(raw.replace(/^\//, ""));
          const map = sorted.find((x) => addr.toLowerCase() === x.prefix.toLowerCase() || addr.toLowerCase().startsWith(x.prefix.toLowerCase().replace(/\/?$/, "/")));
          if (!map) {
            const prefix = "/" + addr.split("/")[1];
            unmapped.add(prefix);
            out.push({ ...base, question: `${f.path} includes ${addr} by its address on the web server. Which folder is ${prefix}? (orbit includes --map ${prefix}=<folder>)` });
            continue;
          }
          const rest = norm(addr.slice(map.prefix.replace(/\/$/, "").length).replace(/^\//, ""));
          const hit = find(map.repo, rest);
          out.push(hit ? { ...base, target: { repo: hit.repo, path: hit.path } } : { ...base, question: `${f.path} includes ${addr}, which points into ${map.repo}, and ${map.repo} has no ${rest}. Was it moved or deleted?` });
        }
      }
    }
    const point = (raw, base, tries) => {
      if (/^([a-z]+:)?\/\//i.test(raw) || raw.includes("<%") || raw.startsWith("data:"))
        return void 0;
      const clean2 = raw.split(/[?#]/)[0];
      if (clean2.startsWith("/")) {
        const addr = "/" + norm(clean2.slice(1));
        const map = sorted.find((x) => addr.toLowerCase().startsWith(x.prefix.toLowerCase().replace(/\/?$/, "/")));
        if (!map) {
          const prefix = "/" + addr.split("/")[1];
          unmapped.add(prefix);
          return { ...base, question: `${f.path} loads ${addr} by its address on the web server. Which folder is ${prefix}?` };
        }
        const rest = norm(addr.slice(map.prefix.replace(/\/$/, "").length).replace(/^\//, ""));
        for (const t of tries) {
          const hit = find(map.repo, rest + t);
          if (hit)
            return { ...base, target: { repo: hit.repo, path: hit.path } };
        }
        return { ...base, question: `${f.path} loads ${addr}, which points into ${map.repo}, and ${map.repo} has no ${rest}.` };
      }
      const path = norm(posix.join(posix.dirname(f.path), clean2));
      if (!path.startsWith("../"))
        for (const t of tries) {
          const hit = find(f.repo, path + t);
          if (hit)
            return { ...base, target: { repo: hit.repo, path: hit.path } };
        }
      if (/\.js$/.test(path))
        for (const ext of [".ts", ".tsx"]) {
          const hit = find(f.repo, path.replace(/\.js$/, ext));
          if (hit)
            return { ...base, target: { repo: hit.repo, path: hit.path } };
        }
      return { ...base, question: `${f.path} points at ${raw}, and ${f.repo} has no such file. Generated, moved, or outside this repo?` };
    };
    if (JS.test(f.path))
      for (const m of f.text.matchAll(JS_IMPORT)) {
        const raw = m[1];
        const base = { kind: "import", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0].replace(/\s+/g, " ").slice(0, 160) };
        if (raw.startsWith(".") || raw.startsWith("/")) {
          const l = point(raw, base, JS_TRY);
          if (l)
            out.push(l);
        } else if (/^(@\/|~\/|#)/.test(raw)) {
          aliases.add(raw.match(/^(@\/|~\/|#[^/]*)/)[1]);
        } else {
          const name2 = raw.startsWith("@") ? raw.split("/").slice(0, 2).join("/") : raw.split("/")[0];
          if (!name2.startsWith("node:"))
            out.push({ ...base, kind: "package", packageName: name2 });
        }
      }
    if (ASP.test(f.path)) {
      for (const m of f.text.matchAll(SCRIPT_SRC)) {
        const l = point(m[1], { kind: "script", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0] }, [""]);
        if (l)
          out.push(l);
      }
      for (const m of f.text.matchAll(STYLESHEET)) {
        const l = point(m[1], { kind: "stylesheet", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0] }, [""]);
        if (l)
          out.push(l);
      }
    }
    if (CSS.test(f.path))
      for (const m of f.text.matchAll(CSS_IMPORT)) {
        const l = point(m[1], { kind: "stylesheet", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0] }, ["", ".css", ".scss"]);
        if (l)
          out.push(l);
      }
    if (SCRIPT.test(f.path)) {
      for (const m of f.text.matchAll(COM))
        if (!BUILT_IN.test(m[1]))
          out.push({ kind: "com object", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0], target: { progId: m[1] } });
    }
    if (PROJECT.test(f.path)) {
      for (const m of f.text.matchAll(PROJECT_REF)) {
        const path = norm(posix.join(posix.dirname(f.path), m[1].replace(/\\/g, "/")));
        const hit = !path.startsWith("../") && find(f.repo, path);
        out.push({ kind: "project reference", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: m[0], ...hit ? { target: { repo: hit.repo, path: hit.path } } : { question: `${f.path} references the project ${m[1]}, which isn't in ${f.repo}. Which repo holds it?` } });
      }
      for (const m of f.text.matchAll(DLL_REF)) {
        const hint = HINT.exec(m[2])?.[1];
        if (!hint)
          continue;
        const assembly = m[1].split(",")[0].trim();
        out.push({ kind: "dll reference", repo: f.repo, path: f.path, line: lineOf(f.text, m.index), text: `<Reference Include="${m[1]}"><HintPath>${hint}</HintPath>`, assembly, hintPath: hint, question: `${f.path} uses a copy of ${assembly}.dll (${hint}). Which repo builds it, and is the copy current?` });
      }
    }
    return out;
  };
  const own = all.filter((f) => f.repo === repo);
  const lines = own.flatMap(linesIn);
  const reached = /* @__PURE__ */ new Map();
  const includesOf = /* @__PURE__ */ new Map();
  const linesOf = (f) => {
    const k = key(f.repo, f.path);
    if (!includesOf.has(k))
      includesOf.set(k, f.repo === repo ? lines.filter((l) => l.repo === f.repo && l.path === f.path) : linesIn(f));
    return includesOf.get(k);
  };
  for (const page of own) {
    const seen = /* @__PURE__ */ new Set([key(page.repo, page.path)]);
    let frontier = [page];
    while (frontier.length) {
      const next = [];
      for (const f of frontier)
        for (const l of linesOf(f)) {
          if (!(l.kind === "include file" || l.kind === "include virtual") || !l.target || !("path" in l.target))
            continue;
          const t = find(l.target.repo, l.target.path);
          const k = key(t.repo, t.path);
          if (!reached.has(k))
            reached.set(k, /* @__PURE__ */ new Set());
          reached.get(k).add(`${page.repo}/${page.path}`);
          if (!seen.has(k)) {
            seen.add(k);
            next.push(t);
          }
        }
      frontier = next;
    }
  }
  const libraries = [...reached].map(([k, by]) => {
    const f = byKey.get(k);
    return { repo: f.repo, path: f.path, includedBy: [...by].sort() };
  }).sort((a, b) => `${a.repo}/${a.path}`.localeCompare(`${b.repo}/${b.path}`));
  const scope = /* @__PURE__ */ new Set([...own.map((f) => key(f.repo, f.path)), ...reached.keys()]);
  const holdsConnection = all.filter((f) => scope.has(key(f.repo, f.path)) && CONNECTION.test(f.text)).map((f) => ({ repo: f.repo, path: f.path }));
  return { repo, files: own.length, lines, libraries, holdsConnection, unmapped: [...unmapped].sort(), aliases: [...aliases].sort() };
}
var area = (path) => {
  const parts = path.split("/");
  return parts.length <= 1 ? "(top level)" : parts.slice(0, Math.min(2, parts.length - 1)).join("/") + "/";
};
function includesText(r, limit = 25) {
  const name2 = (repo, path) => `${repo === r.repo ? "" : repo + "/"}${path}`;
  const count = (...ks) => r.lines.filter((l) => ks.includes(l.kind)).length;
  const out = [
    `${r.repo}: ${r.files} files read; ${count("include file", "include virtual")} includes, ${count("import")} imports of its own files, ${count("package")} of packages, ${count("script", "stylesheet")} scripts and stylesheets, ${count("project reference", "dll reference")} references, ${count("com object")} COM objects`,
    ""
  ];
  const resolved = r.lines.filter((l) => l.target && "path" in l.target);
  const capped2 = (rows) => limit > 0 && rows.length > limit ? [...rows.slice(0, limit), `  \u2026 ${rows.length - limit} more (--json lists them all)`] : rows;
  const outside = resolved.filter((l) => l.target.repo !== r.repo);
  if (outside.length) {
    const by = /* @__PURE__ */ new Map();
    for (const l of outside)
      by.set(name2(l.target.repo, l.target.path), [...by.get(name2(l.target.repo, l.target.path)) ?? [], l]);
    out.push("Built in from other repos:");
    for (const [t, ls] of [...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])))
      out.push(`  ${t}  \u2190 ${ls.length} file${ls.length === 1 ? "" : "s"}, e.g. ${ls[0].path}:${ls[0].line}  ${ls[0].text}`);
    out.push("");
  }
  const inside = resolved.filter((l) => l.target.repo === r.repo && area(l.path) !== area(l.target.path));
  if (inside.length) {
    const by = /* @__PURE__ */ new Map();
    for (const l of inside) {
      const k = l.kind === "import" ? `${area(l.path)} \u2192 ${area(l.target.path)}` : `${l.target.path}`;
      by.set(k, [...by.get(k) ?? [], l]);
    }
    out.push("Within the repo, across folders:");
    out.push(...capped2([...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([k, ls]) => `  ${k}  \u2190 ${ls.length}, e.g. ${ls[0].path}:${ls[0].line}  ${ls[0].text}`)));
    out.push("");
  }
  if (r.libraries.length) {
    out.push("Included by other files (library: true), with every file that builds each in, directly or not:");
    out.push(...capped2(r.libraries.map((x) => `  ${name2(x.repo, x.path)}: ${x.includedBy.length} file${x.includedBy.length === 1 ? "" : "s"} (${x.includedBy.slice(0, 6).map((p) => p.replace(r.repo + "/", "")).join(", ")}${x.includedBy.length > 6 ? ", \u2026" : ""})`)));
    out.push("");
  }
  const pkgs = /* @__PURE__ */ new Map();
  for (const l of r.lines)
    if (l.kind === "package")
      pkgs.set(l.packageName, (pkgs.get(l.packageName) ?? 0) + 1);
  if (pkgs.size) {
    out.push(`Packages (${pkgs.size}; a package is nobody's code on the map unless your organization builds it):`);
    out.push("  " + [...pkgs].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30).map(([p, n]) => `${p} (${n})`).join(", ") + (pkgs.size > 30 ? ", \u2026" : ""));
    out.push("");
  }
  const com = r.lines.filter((l) => l.kind === "com object");
  if (com.length) {
    out.push("COM objects (code or a third party nobody may have mapped):");
    for (const l of com)
      out.push(`  ${l.path}:${l.line}: ${l.target.progId}`);
    out.push("");
  }
  if (r.holdsConnection.length) {
    out.push("Looks like it holds connection details. Name it from where it's included; never open it for its values:");
    for (const x of r.holdsConnection)
      out.push(`  ${name2(x.repo, x.path)}`);
    out.push("");
  }
  const qs = r.lines.filter((l) => l.question);
  if (qs.length || r.aliases.length) {
    out.push(`Questions (${qs.length + r.aliases.length}):`);
    out.push(...capped2(qs.map((l) => `  ${l.question}`)));
    for (const a of r.aliases)
      out.push(`  Imports start with ${a}: which folder is that? It's set in tsconfig.json or the bundler config.`);
    out.push("");
  }
  if (r.unmapped.length)
    out.push(`Web addresses with no folder yet: ${r.unmapped.join(", ")}. Ask which repo each is, and record it under web_addresses in orbit.config.yaml so nobody is asked again.`);
  return out.join("\n").trimEnd();
}

// dist/src/survey.js
import { execFileSync as execFileSync4 } from "node:child_process";
import { readdirSync as readdirSync3, statSync as statSync3 } from "node:fs";
import { join as join9, relative as relative4, sep as sep2 } from "node:path";
function copyOf(codeDir, day2) {
  const git3 = (...args) => execFileSync4("git", ["-C", codeDir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  try {
    const commit = git3("rev-parse", "--short=10", "HEAD");
    const branch = git3("rev-parse", "--abbrev-ref", "HEAD");
    return { commit, ...branch !== "HEAD" ? { branch } : {}, uncommitted: !!git3("status", "--porcelain", "--untracked-files=no", "--", "."), verified_at: `${day2}@${commit}` };
  } catch {
    return null;
  }
}
function copyLine(c) {
  if (!c)
    return "This copy isn't in git, so nothing can say later which code was read or what has changed. Commit it as it is now (`git init`, then one commit) before you read it.";
  const at = `This copy is at ${c.commit}${c.branch ? ` (${c.branch})` : ""}`;
  return c.uncommitted ? `${at}, with changes nobody has committed. Commit them before you read it, or the commit won't say what was read.` : `${at}. On code you read here, write \`verified_at: ${c.verified_at}\`.`;
}
function listCodeFiles(codeDir) {
  try {
    const out = execFileSync4("git", ["-C", codeDir, "ls-files", "-z"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
    return out.split("\0").filter(Boolean).sort();
  } catch {
    const files = [];
    const walk = (d) => {
      for (const name2 of readdirSync3(d).sort()) {
        if (name2.startsWith(".") || name2 === "node_modules")
          continue;
        const p = join9(d, name2);
        if (statSync3(p).isDirectory())
          walk(p);
        else
          files.push(relative4(codeDir, p).split(sep2).join("/"));
      }
    };
    walk(codeDir);
    return files;
  }
}
var folderOf = (file, prefix = "") => {
  const parts = file.slice(prefix.length).split("/");
  if (parts.length === 1)
    return prefix || "(top level)";
  return prefix + parts.slice(0, Math.min(2, parts.length - 1)).join("/") + "/";
};
function survey(g, allFiles, repoName, under) {
  const prefix = under ? under.replace(/^\.\//, "").replace(/\/?$/, "/") : "";
  const inSlice = (f) => f.startsWith(prefix);
  const files = allFiles.filter(inSlice);
  const c = coverage(g);
  const claimed = /* @__PURE__ */ new Set();
  const mapped = [];
  const gone = [];
  const noPaths = [];
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName)
      continue;
    const globs = fieldList(n, "paths");
    if (!globs.length) {
      if (!repoName || repo === repoName)
        noPaths.push(n);
      continue;
    }
    const anywhere = allFiles.filter((f) => matchesAny(f, globs));
    if (!anywhere.length) {
      if ((!repoName || repo === repoName) && (!prefix || globs.some((x) => x.startsWith(prefix))))
        gone.push({ node: n, paths: globs });
      continue;
    }
    const hit = anywhere.filter(inSlice);
    if (!hit.length)
      continue;
    hit.forEach((f) => claimed.add(f));
    mapped.push({ node: n, files: hit.length, traces: g.reachesType(n.id, "persona") });
  }
  const byFolder = /* @__PURE__ */ new Map();
  for (const f of files) {
    if (claimed.has(f))
      continue;
    const d = folderOf(f, prefix);
    byFolder.set(d, [...byFolder.get(d) ?? [], f]);
  }
  const unmapped = [...byFolder.entries()].map(([dir, fs]) => ({ dir, files: fs.length, sample: fs.slice(0, 3).map((f) => f.startsWith(dir) ? f.slice(dir.length) : f) })).sort((a, b) => b.files - a.files || a.dir.localeCompare(b.dir));
  const byTitle7 = (a, b) => a.title.localeCompare(b.title);
  return {
    repo: repoName,
    ...prefix ? { under: prefix } : {},
    files: files.length,
    wanting: {
      useCases: c.orphanedUseCases.map((id) => g.byId.get(id)).sort(byTitle7),
      rules: c.unenforcedRules.map((id) => g.byId.get(id)).sort(byTitle7)
    },
    unread: g.ofType("use_case").filter((u) => u.status !== "contradicted" && !c.orphanedUseCases.includes(u.id) && !stepsOf(u).some((s) => s.read) && !u.reading?.nothing_in.length).filter((u) => !repoName || g.edgesOf(u.id).some((e) => e.type === "realizes" && e.to === u.id && field(g.byId.get(e.from), "repo") === repoName)).sort(byTitle7),
    gone: gone.sort((a, b) => byTitle7(a.node, b.node)),
    mapped: mapped.sort((a, b) => byTitle7(a.node, b.node)),
    noPaths: noPaths.sort(byTitle7),
    unmapped,
    unmappedFiles: files.length - claimed.size
  };
}
function sourceRefs(g, repoName) {
  const out = [];
  const split = (x) => {
    const i = x.indexOf("#");
    return i < 0 ? [x, void 0] : [x.slice(0, i), x.slice(i + 1) || void 0];
  };
  for (const n of g.ofType("implementation")) {
    for (const src of n.review.sources ?? []) {
      if (!src.startsWith(`code:${repoName}/`))
        continue;
      const [path, symbol] = split(src.slice(`code:${repoName}/`.length));
      out.push([n, src, path, symbol]);
    }
    if (field(n, "repo") !== repoName)
      continue;
    for (const l of n.links)
      for (const a of l.at ?? []) {
        const [path, symbol] = split(a);
        out.push([n, `${l.type} ${l.to} at ${a}`, path, symbol]);
      }
    const calls = Array.isArray(n.fields.calls) ? n.fields.calls : [];
    for (const c of calls) {
      const at = c && typeof c === "object" ? c.at : void 0;
      if (typeof at !== "string" || !at)
        continue;
      const [path, symbol] = split(at);
      out.push([n, `calls at ${at}`, path, symbol]);
    }
  }
  for (const n of g.ofType("use_case"))
    for (const s of stepsOf(n))
      for (const c of s.code) {
        if (!c.startsWith(`code:${repoName}/`))
          continue;
        const [path, symbol] = split(c.slice(`code:${repoName}/`.length));
        out.push([n, `step ${s.id}: ${c}`, path, symbol]);
      }
  for (const gap of g.repo.gaps)
    for (const c of [...gap.options.flatMap((o) => o.code), ...gap.answer?.code ?? []]) {
      if (!c.startsWith(`code:${repoName}/`))
        continue;
      const [path, symbol] = split(c.slice(`code:${repoName}/`.length));
      out.push([{ id: gap.id, title: gap.question }, c, path, symbol]);
    }
  return out;
}
function sourceFiles(g, repoName, files) {
  const have = new Set(files);
  return [...new Set(sourceRefs(g, repoName).map(([, , path]) => path).filter((p) => have.has(p)))];
}
var wordIn = (body, w, loose) => new RegExp(`(^|[^A-Za-z0-9_])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9_])`, loose ? "i" : "").test(body);
function brokenTables(g, repoName, text5, schemas = /* @__PURE__ */ new Map()) {
  const out = [];
  for (const n of g.ofType("use_case"))
    for (const s of stepsOf(n).filter((x) => x.read)) {
      const places = s.code.map(refOf).filter((r) => !!r), here = places.filter((r) => r.repo === repoName);
      if (!here.length)
        continue;
      const bodies = here.map((r) => text5(r.path)).filter((b) => b !== void 0);
      for (const t of /* @__PURE__ */ new Set([...s.reads, ...s.changes])) {
        const schema = schemas.get(t.db), table = t.name.split(".").pop();
        const source = `step ${s.id}: ${tableName(t)}`;
        if (out.some((b) => b.node === n && b.source === source))
          continue;
        if (schema && !schema.has(table.toLowerCase()))
          out.push({ node: n, source, problem: "not in the database" });
        else if (here.length === places.length && bodies.length && !bodies.some((b) => wordIn(b, table, true)))
          out.push({ node: n, source, problem: "no table" });
      }
    }
  return out;
}
function brokenSources(g, repoName, files, text5) {
  const have = new Set(files);
  const isFolder = (p) => files.some((f) => f.startsWith(p.replace(/\/?$/, "/")));
  const out = [];
  for (const [node, source, path, symbol] of sourceRefs(g, repoName)) {
    if (!have.has(path)) {
      if (!isFolder(path))
        out.push({ node, source, problem: "no file" });
      continue;
    }
    if (!symbol)
      continue;
    const body = text5(path) ?? "";
    const loose = /\.(asp|aspx|asa|inc|vb|vbs|cls|bas|frm)$/i.test(path);
    if (!symbol.split(".").every((w) => wordIn(body, w, loose)))
      out.push({ node, source, problem: "no symbol" });
  }
  return out.sort((a, b) => a.node.title.localeCompare(b.node.title) || a.source.localeCompare(b.source));
}
function surveyText(g, s) {
  const t = (n) => `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`;
  const out = [`${s.repo ?? "Code"}${s.under ? ` ${s.under}` : ""} against ${g.repo.config.name}: ${s.files} file${s.files === 1 ? "" : "s"}`, ...s.copy === void 0 ? [] : [copyLine(s.copy)], ""];
  if (!g.nodes.some((n) => ["objective", "persona", "use_case", "rule"].includes(n.type))) {
    out.push("Nothing is on the map yet about what people do here. Read it out of the code: who can sign in, what each of them can do, and how. What it should do, and why, still has to come from people.", "");
  }
  if (s.wanting.useCases.length || s.wanting.rules.length) {
    out.push("Start here. The map says these exist and no code is tied to them; look for them in this repo:");
    for (const n of s.wanting.useCases)
      out.push(`  ${n.id}  ${n.title}: nobody has found its code`);
    for (const n of s.wanting.rules)
      out.push(`  ${n.id}  ${t(n)}: nothing in the code follows it`);
    out.push("");
  }
  if (s.unread.length) {
    out.push(`Code found, not read yet (${s.unread.length}). Read how each is done:`);
    for (const n of s.unread)
      out.push(`  ${n.id}  ${n.title}`);
    out.push("");
  }
  if (s.broken?.length) {
    const why = { "no file": "no such file", "no symbol": "the file doesn't contain that symbol", "no table": "none of that step's files names the table", "not in the database": "the database has no such table" };
    out.push(`What the map says about this code and the code doesn't bear out (${s.broken.length}). The code moved, or it was read wrong:`);
    for (const b of s.broken)
      out.push(`  ${b.node.id}  ${b.source}: ${why[b.problem]}`);
    out.push("");
  }
  if (s.notThere?.length) {
    out.push(`This code writes to things the database doesn't have (${s.notThere.length}). It fails when it runs, so what it says it does is not what happens:`);
    for (const x of s.notThere)
      out.push(`  ${x.table}${x.column ? `.${x.column}` : ""}: ${x.at.slice(0, 6).join(", ")}${x.at.length > 6 ? `, and ${x.at.length - 6} more` : ""}`);
    out.push("");
  }
  if (s.procs?.length) {
    out.push(`Stored procedures this code runs that no step lists (${s.procs.length}). \`orbit procs --from <name>\` says what each one sets off:`);
    for (const x of s.procs)
      out.push(`  ${x.name}: ${x.at.slice(0, 6).join(", ")}${x.at.length > 6 ? `, and ${x.at.length - 6} more` : ""}`);
    out.push("");
  }
  if (s.unsaid?.length) {
    out.push(`What the database also does when a step runs (${s.unsaid.length}). Add it to the step, unless that step never sets it off:`);
    for (const x of s.unsaid)
      out.push(`  ${x.useCase}  step ${x.step}: ${x.because} also changes ${x.changes.join(", ")}`);
    out.push("");
  }
  if (s.gone.length) {
    out.push(`On the map, not in the code (${s.gone.length}). Moved, renamed or deleted:`);
    for (const x of s.gone)
      out.push(`  ${x.node.id}  ${x.node.title}: ${x.paths.join(", ")} matches no file`);
    out.push("");
  }
  if (s.mapped.length) {
    out.push(`On the map (${s.mapped.length}):`);
    for (const x of s.mapped)
      out.push(`  ${x.node.title}: ${x.files} file${x.files === 1 ? "" : "s"}${x.traces ? "" : ", and nobody's work leads to it"}`);
    out.push("");
  }
  if (s.noPaths.length) {
    out.push(`On the map with no \`paths\`, so not matched (${s.noPaths.length}): ${s.noPaths.map((n) => n.title).join(", ")}`, "");
  }
  if (s.unmappedFiles) {
    out.push(`Not on the map: ${s.unmappedFiles} file${s.unmappedFiles === 1 ? "" : "s"} in ${s.unmapped.length} folder${s.unmapped.length === 1 ? "" : "s"}`);
    for (const u of s.unmapped)
      out.push(`  ${u.dir.padEnd(32)} ${String(u.files).padStart(5)}  e.g. ${u.sample.join(", ")}`);
    out.push("", "Find out who can reach it before anything else. What nobody can reach any more is worth knowing too: a new version can leave it out.");
  } else
    out.push("Every file is claimed by a code node.");
  return out.join("\n").trimEnd();
}

// dist/src/tables.js
var NAME = String.raw`(?:\[[^\]]+\]|"[^"]+"|${"`"}[^${"`"}]+${"`"}|[A-Za-z_#@][\w$#@]*)`;
var DOTTED = String.raw`${NAME}(?:\s*\.\s*${NAME})*`;
var bare = (s) => s.split(/\s*\.\s*(?![^\[]*\])/).pop().replace(/^[[\"`]|[\]\"`]$/g, "");
var STATEMENT = new RegExp(String.raw`\b(insert\s+into|update|delete\s+from)\s+(${DOTTED})([^\n]*)`, "gi");
var NOT_TABLES = /* @__PURE__ */ new Set(["set", "the", "a", "an", "from", "where", "is", "of", "on", "statistics", "this", "all", "your"]);
function sqlWrites(text5) {
  const out = [];
  text5.split(/\r?\n/).forEach((l, i, lines) => {
    if (/^\s*('|\/\/|--|\*|#|<!--)/.test(l))
      return;
    for (const [, verb, name2, rest] of l.matchAll(STATEMENT)) {
      const table = bare(name2);
      const v = verb.toLowerCase();
      if (NOT_TABLES.has(table.toLowerCase()))
        continue;
      if (v === "update" && !/^\s*set\b/i.test(rest) && !(/^\s*(["'`]\s*[&+;,_\w\s]*)?$/.test(rest) && /(^|["'`])\s*set\b/i.test(lines[i + 1] ?? "")))
        continue;
      const columns = v.startsWith("insert") ? (rest.match(/^\s*\(([^)]*)\)/)?.[1] ?? "").split(",").map((c) => bare(c.trim())).filter((c) => /^\w+$/.test(c)) : [...(rest.match(/^\s*set\b(.*?)(?:\bwhere\b|$)/i)?.[1] ?? "").matchAll(new RegExp(String.raw`(?:^|,)\s*(${DOTTED})\s*=`, "g"))].map((m) => bare(m[1]));
      out.push({ table, columns, line: i + 1 });
    }
  });
  return out;
}
function readSchema(source) {
  const out = /* @__PURE__ */ new Map(), text5 = source.replace(/^\uFEFF/, "");
  const add = (table, column) => {
    const t = bare(table.trim()).toLowerCase();
    if (!out.has(t))
      out.set(t, /* @__PURE__ */ new Set());
    if (column?.trim())
      out.get(t).add(bare(column.trim()).toLowerCase());
  };
  if (!/\bcreate\s+table\b/i.test(text5)) {
    const rows = text5.split(/\r?\n/).map((l) => (l.match(/"(?:[^"]|"")*"|[^,;\t|]+|(?<=[,;\t|])(?=[,;\t|])/g) ?? []).map((c) => c.trim().replace(/^"|"$/g, "")));
    const head = rows.find((r) => r.some(Boolean)) ?? [], isTable = head.findIndex((c) => /^table(_?name)?$/i.test(c)), isColumn = head.findIndex((c) => /^column(_?name)?$/i.test(c));
    if (isTable >= 0 && isColumn >= 0) {
      for (const r of rows)
        if (r !== head && r[isTable])
          add(r[isTable], r[isColumn]);
      return out;
    }
    for (const r of rows) {
      const cells = r.filter(Boolean);
      if (!cells.length || /^(table_?(name|schema|catalog)|column_?name|schema)$/i.test(cells[0]) || /^-+$/.test(cells[0]))
        continue;
      if (cells.length === 1 && cells[0].includes("."))
        add(cells[0].split(".").slice(-2)[0], cells[0].split(".").pop());
      else if (cells.length === 1)
        add(cells[0]);
      else
        add(cells[cells.length - 2], cells[cells.length - 1]);
    }
    return out;
  }
  const sql = text5.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const make = new RegExp(String.raw`\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(${DOTTED})\s*\(|\balter\s+table\s+(${DOTTED})\s+(add|drop)\s+(?:column\s+)?(${NAME})|\bdrop\s+table\s+(?:if\s+exists\s+)?(${DOTTED})`, "gi");
  for (const m of sql.matchAll(make)) {
    if (m[5])
      out.delete(bare(m[5]).toLowerCase());
    else if (m[2]) {
      if (/^(constraint|primary|foreign|unique|check|default|index)$/i.test(bare(m[4])))
        continue;
      if (m[3].toLowerCase() === "add")
        add(m[2], m[4]);
      else
        out.get(bare(m[2]).toLowerCase())?.delete(bare(m[4]).toLowerCase());
    } else {
      add(m[1]);
      let depth = 1, start = m.index + m[0].length;
      for (let i = start; i < sql.length && depth; i++) {
        const c = sql[i];
        if (c === "(")
          depth++;
        if (c === ")")
          depth--;
        if (c === "," && depth === 1 || !depth) {
          const word = sql.slice(start, i).trim().match(new RegExp(`^${NAME}`))?.[0];
          if (word && !/^(constraint|primary|foreign|unique|check|key|index|period|like)$/i.test(word))
            add(m[1], word);
          start = i + 1;
        }
      }
    }
  }
  return out;
}
function joinSchemas(parts) {
  const out = /* @__PURE__ */ new Map();
  for (const p of parts)
    for (const [t, cs] of p)
      out.set(t, /* @__PURE__ */ new Set([...out.get(t) ?? [], ...cs]));
  return out;
}
function notInDatabase(schemas, files) {
  if (!schemas.length)
    return [];
  const out = /* @__PURE__ */ new Map();
  const note = (table, column, at) => {
    const key2 = `${table}.${column ?? ""}`.toLowerCase();
    const had = out.get(key2) ?? { table, ...column ? { column } : {}, at: [] };
    if (!had.at.includes(at))
      had.at.push(at);
    out.set(key2, had);
  };
  for (const { path, uses: uses2 } of files)
    for (const u of uses2) {
      const have = schemas.map((s) => s.get(u.table.toLowerCase())).filter((x) => !!x);
      if (!have.length)
        note(u.table, void 0, `${path}:${u.line}`);
      else
        for (const c of u.columns)
          if (have.every((s) => s.size && !s.has(c.toLowerCase())))
            note(u.table, c, `${path}:${u.line}`);
    }
  return [...out.values()].sort((a, b) => a.table.localeCompare(b.table) || (a.column ?? "").localeCompare(b.column ?? ""));
}

// dist/src/procs.js
var LEX = /(\s+|--[^\n]*)|(\/\*)|N?'((?:[^']|'')*)'?|\[((?:[^\]]|\]\])*)\]|"((?:[^"]|"")*)"|([@#\p{L}_$][\w@#$\p{L}]*)|(\d[\w.]*|\S)/uy;
function tokens(text5) {
  const out = [];
  let line2 = 1, at = 0;
  const lines = (from2, to) => {
    for (let i = from2; i < to; i++)
      if (text5.charCodeAt(i) === 10)
        line2++;
  };
  while (at < text5.length) {
    LEX.lastIndex = at;
    const m = LEX.exec(text5);
    if (!m)
      break;
    let to = LEX.lastIndex;
    if (m[2]) {
      for (let depth = 1; depth && to < text5.length; ) {
        if (text5.startsWith("*/", to)) {
          depth--;
          to += 2;
        } else if (text5.startsWith("/*", to)) {
          depth++;
          to += 2;
        } else
          to++;
      }
    } else if (m[1] === void 0) {
      const add = (kind, t) => out.push({ kind, text: t, up: kind === "word" ? t.toUpperCase() : "", line: line2, from: at, to });
      if (m[3] !== void 0)
        add("text", m[3]);
      else if (m[4] !== void 0)
        add("name", m[4].replace(/\]\]/g, "]"));
      else if (m[5] !== void 0)
        add("name", m[5].replace(/""/g, '"'));
      else if (m[6] !== void 0)
        add("word", m[6]);
      else
        add("mark", m[7]);
    }
    lines(at, to);
    at = to;
  }
  return out;
}
var KEYWORDS = new Set("ADD ALL ALTER AND ANY AS ASC BEGIN BETWEEN BREAK BY CASE CATCH CLOSE COMMIT CONTINUE CREATE CROSS CURSOR DEALLOCATE DECLARE DEFAULT DELETE DESC DISTINCT DROP ELSE END EXCEPT EXEC EXECUTE EXISTS FETCH FOR FROM FULL GO GOTO GROUP HAVING IF IN INNER INSERT INTERSECT INTO IS JOIN LEFT LIKE MERGE NOT NULL OF ON OPEN OPTION OR ORDER OUTER OUTPUT PERCENT PIVOT PRINT RAISERROR RETURN RETURNS RIGHT ROLLBACK SELECT SET STATISTICS TABLE TABLESAMPLE THEN THROW TOP TRAN TRANSACTION TRUNCATE TRY UNION UNPIVOT UPDATE USING VALUES VIEW WAITFOR WHEN WHERE WHILE WITH".split(" "));
var isName = (t) => !!t && (t.kind === "name" || t.kind === "word" && !KEYWORDS.has(t.up));
function nameAt(ts, i) {
  if (!isName(ts[i]))
    return null;
  const parts = [ts[i].text];
  for (i++; ts[i]?.text === "." && ts[i].kind === "mark"; ) {
    const t = ts[i + 1];
    if (t && (t.kind === "name" || t.kind === "word")) {
      parts.push(t.text);
      i += 2;
    } else if (t?.kind === "mark" && t.text === ".") {
      parts.push("");
      i++;
    } else
      break;
  }
  return { parts, next: i };
}
function closes(ts, i) {
  let depth = 0;
  for (let j = i; j < ts.length; j++) {
    if (ts[j].kind !== "mark")
      continue;
    if (ts[j].text === "(")
      depth++;
    else if (ts[j].text === ")" && !--depth)
      return j;
  }
  return ts.length - 1;
}
var opens = (t) => t?.kind === "mark" && t.text === "(";
var HINTS = new Set("NOLOCK READUNCOMMITTED READCOMMITTED READPAST HOLDLOCK SERIALIZABLE ROWLOCK PAGLOCK TABLOCK TABLOCKX UPDLOCK XLOCK INDEX NOWAIT NOEXPAND".split(" "));
var ELSEWHERE = /* @__PURE__ */ new Set(["OPENQUERY", "OPENROWSET", "OPENDATASOURCE"]);
var kept = (table) => !/^[@#]/.test(table) && !/^(inserted|deleted)$/i.test(table) && !/(^|\.)(sys|information_schema)\./i.test(table);
function uses(ts) {
  const runs = [], open = [];
  const reads2 = [], writes = [];
  const aliases = [], withs = [];
  const up = (i) => ts[i]?.up ?? "";
  const top = (i) => up(i) !== "TOP" ? i : (i = opens(ts[i + 1]) ? closes(ts, i + 1) + 1 : i + 2, up(i) === "PERCENT" ? i + 1 : i);
  let done = -1;
  const tableAt = (i) => {
    let from2;
    if (opens(ts[i]))
      i = closes(ts, i) + 1;
    else {
      const n = nameAt(ts, i);
      if (!n)
        return i;
      i = n.next;
      const last2 = n.parts[n.parts.length - 1];
      if (opens(ts[i]) && !HINTS.has(up(i + 1))) {
        if (ELSEWHERE.has(last2.toUpperCase()))
          open.push({ line: ts[i].line, why: "asks another server" });
        else
          runs.push({ name: n.parts.join("."), line: ts[i].line, maybe: true });
        i = closes(ts, i) + 1;
      } else {
        from2 = n.parts;
        reads2.push({ parts: n.parts, at: i });
        if (opens(ts[i]))
          i = closes(ts, i) + 1;
      }
    }
    if (up(i) === "AS")
      i++;
    if (isName(ts[i])) {
      if (from2)
        aliases.push({ name: ts[i].text.toLowerCase(), parts: from2, at: i });
      i++;
    }
    if (up(i) === "WITH" && opens(ts[i + 1]))
      i = closes(ts, i + 1) + 1;
    else if (opens(ts[i]) && HINTS.has(up(i + 1)))
      i = closes(ts, i) + 1;
    return i;
  };
  const save = (i, how) => {
    const n = nameAt(ts, i);
    if (n)
      writes.push({ parts: n.parts, how, at: i });
    return n;
  };
  for (let i = 0; i < ts.length; i++) {
    const before = up(i - 1);
    switch (up(i)) {
      case "EXEC":
      case "EXECUTE": {
        if (up(i + 1) === "AS" || before === "WITH" || before === ",")
          break;
        const j = /^@/.test(ts[i + 1]?.text ?? "") && ts[i + 2]?.text === "=" ? i + 3 : i + 1;
        const n = nameAt(ts, j);
        if (opens(ts[j]) || /^@/.test(ts[j]?.text ?? "") || /^sp_executesql$/i.test(n?.parts.at(-1) ?? ""))
          open.push({ line: ts[i].line, why: "puts its SQL together while it runs" });
        else if (n)
          runs.push({ name: n.parts.filter(Boolean).join("."), line: ts[i].line });
        break;
      }
      case "INSERT": {
        let j = top(i + 1);
        if (up(j) === "INTO")
          done = j++;
        save(j, "insert");
        break;
      }
      case "UPDATE":
        if (before !== "FOR" && before !== "ON")
          save(top(i + 1), "update");
        break;
      case "DELETE": {
        if (before === "ON")
          break;
        let j = top(i + 1);
        if (up(j) === "FROM")
          done = j++;
        save(j, "delete");
        break;
      }
      case "DISABLE":
        if (up(i + 1) === "TRIGGER")
          open.push({ line: ts[i].line, why: "switches a trigger off while it runs" });
        break;
      case "TRUNCATE":
        if (up(i + 1) === "TABLE")
          save(i + 2, "empty");
        break;
      case "MERGE": {
        let j = top(i + 1);
        if (up(j) === "INTO")
          done = j++;
        const n = nameAt(ts, j);
        if (!n)
          break;
        const how = /* @__PURE__ */ new Set();
        for (let k = n.next, depth = 0; k < ts.length && !(ts[k].text === ";" && !depth); k++) {
          if (up(k) === "THEN" && /^(INSERT|UPDATE|DELETE)$/.test(up(k + 1)))
            how.add(up(k + 1).toLowerCase());
        }
        for (const h of how)
          save(j, h);
        break;
      }
      case "INTO":
        if (done !== i)
          save(i + 1, "insert");
        break;
      case "FROM":
        if (done === i || /^(NEXT|PRIOR|FIRST|LAST|FETCH|DISTINCT)$/.test(before) || /^(ABSOLUTE|RELATIVE)$/.test(up(i - 2)))
          break;
        for (let j = tableAt(i + 1); ts[j]?.kind === "mark" && ts[j].text === ","; )
          j = tableAt(j + 1);
        break;
      case "JOIN":
      case "APPLY":
      case "USING":
        tableAt(i + 1);
        break;
      case "WITH":
        for (let j = i + 1; ; ) {
          if (!isName(ts[j]))
            break;
          const name2 = ts[j].text.toLowerCase();
          j = opens(ts[j + 1]) ? closes(ts, j + 1) + 1 : j + 1;
          if (up(j) !== "AS" || !opens(ts[j + 1]))
            break;
          const to = closes(ts, j + 1);
          withs.push({ name: name2, from: j + 1, to });
          if (ts[to + 1]?.text !== ",")
            break;
          j = to + 2;
        }
        break;
      default:
        if (isName(ts[i]) && ts[i - 1]?.text !== ".") {
          const n = nameAt(ts, i);
          if (n.parts.length > 1 && opens(ts[n.next]))
            runs.push({ name: n.parts.join("."), line: ts[i].line, maybe: true });
        }
    }
  }
  const real = (parts, at, deep = 0) => {
    if (parts.length > 1)
      return parts;
    const name2 = parts[0].toLowerCase();
    const same2 = aliases.filter((a) => a.name === name2 && a.parts.join(".").toLowerCase() !== name2);
    const alias = same2.find((a) => a.at >= at) ?? same2.at(-1);
    if (alias && deep < 5)
      return real(alias.parts, alias.at, deep + 1);
    const w = withs.find((x) => x.name === name2);
    if (!w)
      return parts;
    const inside = reads2.find((r) => r.at > w.from && r.at <= w.to && r.parts.join(".").toLowerCase() !== name2);
    return inside && deep < 5 ? real(inside.parts, inside.at, deep + 1) : null;
  };
  const named2 = new Set(withs.map((w) => w.name));
  const words2 = (parts) => parts.join(".");
  return {
    runs,
    open,
    reads: [...new Set(reads2.filter((r) => !(r.parts.length === 1 && named2.has(r.parts[0].toLowerCase()))).map((r) => words2(r.parts)))].filter(kept),
    writes: writes.map((w) => ({ table: words2(real(w.parts, w.at) ?? ["#"]), how: w.how, line: ts[w.at].line })).filter((w) => kept(w.table))
  };
}
var KIND = { PROC: "procedure", PROCEDURE: "procedure", FUNCTION: "function", VIEW: "view", TRIGGER: "trigger" };
function readSql(text5, file) {
  const ts = tokens(text5), code = [], follows = [], off = [];
  const alone = (i) => ts[i].up === "GO" && ts[i - 1]?.line !== ts[i].line && (ts[i + 1]?.line !== ts[i].line || /^\d+$/.test(ts[i + 1].text));
  const headAt = (i) => {
    if (ts[i].up !== "CREATE" && ts[i].up !== "ALTER")
      return null;
    const j = ts[i + 1]?.up === "OR" ? i + 3 : i + 1;
    return KIND[ts[j]?.up ?? ""] ? j : null;
  };
  let rest = "", kept2 = 0, table = "";
  for (let i = 0; i < ts.length; i++) {
    const j = headAt(i);
    const n = j === null ? null : nameAt(ts, j + 1);
    if (j !== null && n) {
      let end = n.next;
      while (end < ts.length && !alone(end) && headAt(end) === null)
        end++;
      const c = { name: n.parts.join("."), kind: KIND[ts[j].up], file, line: ts[i].line, runs: [], reads: [], writes: [], open: [] };
      let body = n.next;
      if (c.kind === "trigger" && ts[body]?.up === "ON") {
        const t = nameAt(ts, body + 1);
        while (body < end && ts[body].up !== "AS")
          body++;
        const head = ts.slice(t?.next ?? n.next, body).map((x) => x.up);
        if (!t || (head[0] ?? "") === "SERVER" || /^DATABASE$/i.test(t.parts[0])) {
          rest += text5.slice(kept2, ts[i].from);
          kept2 = ts[end - 1].to;
          i = end - 1;
          continue;
        }
        c.on = { table: t.parts.join("."), when: ["insert", "update", "delete"].filter((e) => head.includes(e.toUpperCase())), instead: head.includes("INSTEAD") };
      }
      Object.assign(c, uses(ts.slice(body, end)));
      code.push(c);
      rest += text5.slice(kept2, ts[i].from);
      kept2 = ts[end - 1].to;
      i = end - 1;
      continue;
    }
    if ((ts[i].up === "CREATE" || ts[i].up === "ALTER") && ts[i + 1]?.up === "TABLE")
      table = nameAt(ts, i + 2)?.parts.join(".") ?? "";
    if (ts[i].up === "REFERENCES" && table) {
      const to = nameAt(ts, i + 1);
      let k = to ? opens(ts[to.next]) ? closes(ts, to.next) + 1 : to.next : i;
      for (; to && ts[k]?.up === "ON"; k += /^(SET|NO)$/.test(ts[k + 2]?.up ?? "") ? 4 : 3) {
        const when = ts[k + 1]?.up.toLowerCase(), act = ts[k + 2]?.up;
        if (act === "CASCADE" || act === "SET")
          follows.push({ to: to.parts.join("."), table, when, how: act === "SET" ? "update" : when });
      }
    }
    if (ts[i].up === "DISABLE" && ts[i + 1]?.up === "TRIGGER") {
      const t = nameAt(ts, i + 2), on = t && ts[t.next]?.up === "ON" ? nameAt(ts, t.next + 1) : null;
      if (ts[i + 2]?.up === "ALL")
        off.push({ trigger: "", table: on?.parts.join(".") ?? table });
      else if (t)
        off.push({ trigger: t.parts.join("."), table: on?.parts.join(".") ?? table });
    }
  }
  return { code, rest: rest + text5.slice(kept2), follows, off };
}
var keyOf = (name2) => {
  const p = name2.toLowerCase().split(".");
  return `${p.length > 1 && p[p.length - 2] ? p[p.length - 2] : "dbo"}.${p[p.length - 1]}`;
};
var last = (name2) => name2.split(".").pop();
var short2 = (name2) => name2.replace(/^dbo\./i, "");
var away = (name2) => name2.split(".").slice(0, -2).filter(Boolean).join(".");
function rowsOf(text5) {
  const cells = (l) => (l.match(/"(?:[^"]|"")*"|[^,;\t|]+|(?<=[,;\t|])(?=[,;\t|]|$)/g) ?? []).map((c) => c.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
  const all = text5.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()).map(cells);
  const head = (all[0] ?? []).map((c) => c.toLowerCase());
  return { head, rows: all.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""]))) };
}
function readDatabase(files) {
  const parts = [], code = [], synonyms = /* @__PURE__ */ new Map(), follows = /* @__PURE__ */ new Map();
  const off = /* @__PURE__ */ new Set(), offTables = /* @__PURE__ */ new Set(), follow2 = (x) => {
    const had = follows.get(keyOf(x.to)) ?? [];
    if (!had.some((h) => keyOf(h.table) === keyOf(x.table) && h.when === x.when))
      follows.set(keyOf(x.to), [...had, x]);
  };
  const called = [];
  const listed2 = [];
  for (const { path, text: text5 } of files) {
    if (/\.sql$/i.test(path)) {
      const r = readSql(text5, path);
      code.push(...r.code);
      r.follows.forEach(follow2);
      for (const o of r.off)
        o.trigger ? off.add(last(o.trigger).toLowerCase()) : offTables.add(keyOf(o.table));
      if (/\b(create|alter)\s+table\b/i.test(r.rest))
        parts.push(readSchema(r.rest));
      for (const [, name2, to] of r.rest.matchAll(/\bcreate\s+synonym\s+(\S+)\s+for\s+([^\s;]+)/gi))
        synonyms.set(keyOf(name2.replace(/[[\]"]/g, "")), to.replace(/[[\]"]/g, "").toLowerCase());
      continue;
    }
    const { head, rows } = rowsOf(text5), has = (...h) => h.every((x) => head.includes(x));
    if (has("trigger", "table")) {
      for (const r of rows) {
        const table = [r.schema, r.table].filter(Boolean).join(".");
        if (/^(true|1)$/i.test(r.off ?? ""))
          off.add(r.trigger.toLowerCase());
        if (/^(insert|update|delete)$/i.test(r.on ?? ""))
          listed2.push({ name: [r.schema, r.trigger].filter(Boolean).join("."), table, when: r.on.toLowerCase(), instead: /^(true|1)$/i.test(r.instead ?? "") });
      }
    } else if (has("name", "stands_for"))
      for (const r of rows)
        synonyms.set(keyOf([r.schema, r.name].filter(Boolean).join(".")), r.stands_for.replace(/[[\]"]/g, "").toLowerCase());
    else if (has("table", "to_table")) {
      for (const r of rows)
        for (const when of ["delete", "update"]) {
          const act = (r[`on_${when}`] ?? "").toUpperCase();
          if (act === "CASCADE" || act.startsWith("SET"))
            follow2({ to: r.to_table, table: r.table, when, how: act === "CASCADE" ? when : "update" });
        }
    } else if (has("from", "to_name"))
      called.push(...rows);
    else if (has("job", "command"))
      continue;
    else
      parts.push(readSchema(text5));
  }
  for (const t of listed2) {
    const had = code.find((c) => c.kind === "trigger" && last(c.name).toLowerCase() === last(t.name).toLowerCase());
    if (!had)
      code.push({ name: t.name, kind: "trigger", file: "", line: 0, on: { table: t.table, when: [t.when], instead: t.instead }, runs: [], reads: [], writes: [], open: [{ line: 0, why: "can't be read here" }] });
    else if (had.on && !had.on.when.includes(t.when))
      had.on.when.push(t.when);
  }
  for (const r of called) {
    const c = code.find((x) => keyOf(x.name) === keyOf(r.from)), to = [r.to_server, r.to_database, r.to_schema || "dbo", r.to_name].filter(Boolean).join(".");
    if (!c || !r.to_name || !(r.to_kind || r.to_database) || keyOf(to) === keyOf(c.on?.table ?? ""))
      continue;
    if (![...c.runs.map((x) => x.name), ...c.reads, ...c.writes.map((w) => w.table)].some((n) => keyOf(n) === keyOf(to)))
      c.open.push({ line: c.line, why: `uses ${short2(to)}, and it isn't clear how` });
  }
  for (const c of code)
    if (c.kind === "trigger" && (off.has(last(c.name).toLowerCase()) || c.on && offTables.has(keyOf(c.on.table))))
      c.off = true;
  return { schema: joinSchemas(parts), code: code.sort((a, b) => a.name.localeCompare(b.name)), synonyms, follows };
}
function findCode(db, name2) {
  if (away(name2))
    return void 0;
  const key2 = keyOf(name2);
  return db.code.find((c) => keyOf(c.name) === key2) ?? (name2.includes(".") ? void 0 : db.code.find((c) => last(c.name).toLowerCase() === name2.toLowerCase()));
}
var DOES = { insert: "adds to", update: "changes", delete: "deletes from", empty: "empties" };
var DOING = { insert: "adding", update: "changing", delete: "deleting", empty: "emptying" };
function follow(db, start) {
  const from2 = findCode(db, start);
  const table = !from2 && (db.schema.has(last(start).toLowerCase()) || db.follows.has(keyOf(start)) || db.code.some((c) => c.on && keyOf(c.on.table) === keyOf(start))) ? start : void 0;
  if (!from2 && !table)
    return null;
  const lines = [], seen = /* @__PURE__ */ new Set(), every = /* @__PURE__ */ new Set(), reads2 = /* @__PURE__ */ new Map(), changes = /* @__PURE__ */ new Map(), missing = /* @__PURE__ */ new Set(), open = [];
  const say = (depth, text5) => {
    if (!(lines.at(-1)?.depth === depth && lines.at(-1)?.text === text5))
      lines.push({ depth, text: text5 });
  };
  const real = (name2) => short2(db.synonyms.get(keyOf(name2)) && !away(name2) ? db.synonyms.get(keyOf(name2)) : name2);
  const note = (to, name2) => {
    if (!to.has(name2.toLowerCase()))
      to.set(name2.toLowerCase(), name2);
  };
  const fires = (name2, how, depth, path) => {
    if (how === "empty")
      return;
    for (const t of db.code.filter((c) => c.on && c.on.when.includes(how) && keyOf(c.on.table) === keyOf(name2))) {
      if (path.includes(t))
        continue;
      if (t.off)
        say(depth, `(${short2(t.name)} would run here, and somebody switched it off)`);
      else {
        say(depth, t.on.instead ? `${short2(t.name)} runs instead` : `sets off ${short2(t.name)}`);
        walk(t, depth + 1, path);
      }
    }
    for (const f of db.follows.get(keyOf(name2)) ?? [])
      if (f.when === how) {
        say(depth, `${f.how === "delete" ? "deletes" : "changes"} the rows of ${short2(f.table)} that point to it`);
        const again = changes.has(short2(f.table).toLowerCase());
        note(changes, short2(f.table));
        if (!again)
          fires(f.table, f.how, depth + 1, path);
      }
  };
  const walk = (c, depth, path) => {
    if (seen.has(c))
      return void (c.runs.length || c.writes.length ? say(depth, "(as above)") : 0);
    seen.add(c);
    if (!every.has(c))
      for (const o of c.open)
        open.push({ file: c.file, name: short2(c.name), ...o });
    every.add(c);
    const on = [...path, c], told = /* @__PURE__ */ new Set();
    for (const w of c.writes) {
      const name2 = real(w.table), key2 = `${w.how} ${name2.toLowerCase()}`;
      if (told.has(key2))
        continue;
      told.add(key2);
      const view = findCode(db, name2)?.kind === "view" ? findCode(db, name2) : void 0;
      const instead = db.code.some((t) => t.on?.instead && !t.off && !on.includes(t) && t.on.when.includes(w.how) && keyOf(t.on.table) === keyOf(name2));
      say(depth, `${DOES[w.how]} ${name2}${view && !instead ? `, a view over ${view.reads.map(short2).join(", ")}` : ""}`);
      if (view && !instead)
        view.reads.forEach((r) => note(changes, real(r)));
      else if (!instead)
        note(changes, name2);
      fires(name2, w.how, depth + 1, on);
    }
    for (const r of c.runs) {
      const name2 = real(r.name), to = findCode(db, name2);
      if (!to && r.maybe || told.has(`run ${name2.toLowerCase()}`))
        continue;
      told.add(`run ${name2.toLowerCase()}`);
      if (!to) {
        missing.add(name2);
        say(depth, `runs ${name2}, which isn't here${/^(sp|xp)_/i.test(last(name2)) ? " (most likely SQL Server's own)" : ""}`);
      } else if (on.includes(to))
        say(depth, `runs ${short2(to.name)} again`);
      else {
        say(depth, `${to.kind === "function" ? "uses" : "runs"} ${short2(to.name)}`);
        walk(to, depth + 1, on);
      }
    }
    const plain4 = [];
    for (const r of c.reads) {
      const name2 = real(r), view = findCode(db, name2);
      if (view?.kind === "view") {
        say(depth, `reads ${short2(view.name)}, a view`);
        walk(view, depth + 1, on);
      } else {
        note(reads2, name2);
        plain4.push(name2);
      }
    }
    if (plain4.length)
      say(depth, `reads ${plain4.join(", ")}`);
  };
  if (from2)
    walk(from2, 0, []);
  else {
    const told = /* @__PURE__ */ new Map();
    for (const how of ["insert", "update", "delete"]) {
      seen.clear();
      fires(table, how, 1, []);
      const mine = lines.splice(0), key2 = JSON.stringify(mine);
      if (mine.length)
        told.set(key2, { hows: [...told.get(key2)?.hows ?? [], DOING[how]], lines: mine });
    }
    for (const t of told.values())
      lines.push({ depth: 0, text: `${t.hows.length > 1 ? `${t.hows.slice(0, -1).join(", ")} or ${t.hows.at(-1)}` : t.hows[0]} a row` }, ...t.lines);
  }
  const many = new Set(db.code.filter((c, i) => db.code.findIndex((x) => x.file === c.file) !== i).map((c) => c.file));
  const files = [...every].filter((c) => c.file).map((c) => many.has(c.file) ? `${c.file}#${last(c.name)}` : c.file);
  return { lines, code: [...every], files, reads: [...reads2].filter(([k]) => !changes.has(k)).map(([, v]) => v), changes: [...changes.values()], missing: [...missing], open };
}
function followText(start, f, database) {
  const table = (t) => `${database}.${t}`;
  const first2 = f.code.find((c) => last(c.name).toLowerCase() === last(start).toLowerCase());
  const out = [first2 ? `${short2(first2.name)} (${first2.file})` : `Saving to ${short2(start)}`, ...f.lines.map((l) => "  ".repeat(l.depth + 1) + l.text)];
  if (!f.lines.length)
    out.push(first2 ? "  saves nothing and runs nothing" : "  sets nothing off");
  if (f.files.length || f.changes.length) {
    out.push("", "On a step that starts this:");
    if (f.files.length)
      out.push(`  code: ${f.files.join(", ")}`);
    if (f.reads.length)
      out.push(`  reads: [${f.reads.map(table).join(", ")}]`);
    if (f.changes.length)
      out.push(`  changes: [${f.changes.map(table).join(", ")}]`);
  }
  if (f.missing.length)
    out.push("", `Not among the files, so nobody knows what they do: ${f.missing.join(", ")}`);
  if (f.open.length)
    out.push("", "Read these yourself. The names above leave out whatever they do:", ...f.open.map((o) => `  ${o.file ? `${o.file}:${o.line}` : o.name}: ${o.why}`));
  return out.join("\n");
}
function databaseText(db) {
  const of = (k) => db.code.filter((c) => c.kind === k), many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const out = [`${many(of("procedure").length, "procedure")}, ${many(of("function").length, "function")}, ${many(of("view").length, "view")}, ${many(of("trigger").length, "trigger")}`];
  const triggers = of("trigger");
  if (triggers.length)
    out.push("", "Run on their own when a row is saved:", ...triggers.map((t) => `  ${t.on ? short2(t.on.table) : "?"}: ${short2(t.name)}, on ${t.on?.when.join(", ") ?? "?"}${t.on?.instead ? ", instead of saving it" : ""}${t.off ? " (switched off)" : ""}`));
  if (db.follows.size)
    out.push("", "Rows that go or change with the row they point to, because a foreign key says so:", ...[...db.follows.values()].map((xs) => `  ${short2(xs[0].to)}: ${xs.map((x) => short2(x.table)).join(", ")}`));
  const started = new Set(db.code.flatMap((c) => c.runs.map((r) => findCode(db, r.name))));
  const alone = of("procedure").filter((c) => !started.has(c));
  if (alone.length)
    out.push("", `Procedures nothing in the database runs (${alone.length}). An app or a job does, or nobody does any more:`, ...alone.map((c) => `  ${short2(c.name)}`));
  const open = db.code.flatMap((c) => c.open.map((o) => `  ${c.file ? `${c.file}:${o.line}` : short2(c.name)}: ${o.why}`));
  if (open.length)
    out.push("", `Can't be followed (${open.length}). Read these yourself:`, ...open);
  return out.join("\n");
}
function procsNamed(db, files) {
  const byName = new Map(db.code.filter((c) => c.kind === "procedure").map((c) => [last(c.name).toLowerCase(), c]));
  const out = /* @__PURE__ */ new Map();
  for (const { path, text: text5 } of files)
    text5.split(/\r?\n/).forEach((l, i) => {
      if (/^\s*('|\/\/|--|\*|#|<!--)/.test(l))
        return;
      const said = [...l.matchAll(/["'`]([^"'`]+)/g)].map((m) => m[1]).concat([...l.matchAll(/\bexec(?:ute)?\s+([\w.[\]$#]+)/gi)].map((m) => m[1]));
      for (const c of new Set(said.flatMap((x) => (x.match(/[\w$#]+/g) ?? []).map((w) => byName.get(w.toLowerCase())).filter((c2) => !!c2))))
        out.set(c, [...out.get(c) ?? [], `${path}:${i + 1}`]);
    });
  return out;
}
function unsaid(databases, useCases) {
  const out = [];
  for (const u of useCases)
    for (const s of u.steps)
      for (const [id, db] of databases) {
        const says = new Set(s.changes.filter((t) => t.db === id).map((t) => short2(t.name).toLowerCase()));
        const starts = db.code.filter((c) => c.kind === "procedure" && c.file && s.code.some((r) => {
          const [path, symbol] = r.split("#");
          return symbol ? last(symbol).toLowerCase() === last(c.name).toLowerCase() : path.split("/").pop().toLowerCase() === c.file.split("/").pop().toLowerCase();
        }));
        const said = /* @__PURE__ */ new Set();
        const add = (because, f) => {
          const more = (f?.changes ?? []).filter((t) => !says.has(t.toLowerCase()) && !said.has(t.toLowerCase()));
          more.forEach((t) => said.add(t.toLowerCase()));
          if (more.length)
            out.push({ useCase: u.id, step: s.id, because, changes: more });
        };
        for (const c of starts)
          add(`${short2(c.name)}`, follow(db, c.name));
        for (const t of s.changes)
          if (t.db === id)
            add(`saving to ${t.name}`, follow(db, t.name));
      }
  return out;
}

// dist/src/parity.js
function parity(g, from2, to) {
  const isBuilt = (n) => g.nodeTypes.get(n.type)?.layer === "implementation";
  const repoOf = (id) => field(g.byId.get(id), "repo");
  const repos = [...new Set(g.ofType("implementation").map((n) => field(n, "repo")).filter((r) => !!r))].sort();
  const rows = /* @__PURE__ */ new Map();
  const row = (id) => {
    if (!rows.has(id))
      rows.set(id, { node: g.byId.get(id), from: [], to: [] });
    return rows.get(id);
  };
  const knownFalse = [];
  const deps = { from: /* @__PURE__ */ new Set(), to: /* @__PURE__ */ new Set() };
  for (const e of g.edges) {
    const code = g.byId.get(e.from);
    if (code.type !== "implementation")
      continue;
    const repo = repoOf(e.from);
    if (repo !== from2 && repo !== to)
      continue;
    const target = g.byId.get(e.to);
    if (target.type === "integration") {
      if (e.status !== "contradicted")
        deps[repo === from2 ? "from" : "to"].add(e.to);
      continue;
    }
    if (isBuilt(target))
      continue;
    if (e.status === "contradicted") {
      if (repo === from2)
        knownFalse.push({ edge: e, code, node: target });
      continue;
    }
    const r = row(e.to);
    if (repo === from2 && !r.from.includes(code))
      r.from.push(code);
    if (repo === to && !r.to.includes(code))
      r.to.push(code);
  }
  const order = (a, b) => a.node.type.localeCompare(b.node.type) || a.node.title.localeCompare(b.node.title);
  const all = [...rows.values()].sort(order);
  const inFrom = (ref) => !!ref?.startsWith(`code:${from2}/`);
  return {
    from: from2,
    to,
    repos,
    carried: all.filter((r) => r.from.length && r.to.length),
    missing: all.filter((r) => r.from.length && !r.to.length),
    added: all.filter((r) => !r.from.length && r.to.length),
    toDecide: decisions(g).filter((d) => isOpen(d) && d.sides.some((s) => s.option.code.some(inFrom))),
    wrong: wrongs(g).filter((w) => inFrom(w.ref)),
    knownFalse,
    thirdParties: [...deps.from].filter((id) => !deps.to.has(id)).map((id) => g.byId.get(id)).sort((a, b) => a.title.localeCompare(b.title))
  };
}
function parityText(g, p) {
  const repos = `Repos on the map: ${p.repos.join(", ") || "none"}.`;
  if (!p.repos.includes(p.from))
    return `No code on the map has \`repo: ${p.from}\`. ${repos}`;
  const t = (n) => `${n.title} (${g.label(n.type)}, ${TRUST_WORDS[g.trust(n.id)]})`;
  const names2 = (ns) => ns.map((n) => n.title).join(", ");
  const verb = (e) => g.linkTypes.get(e.type)?.verb ?? e.type.replace(/_/g, " ");
  const total = p.carried.length + p.missing.length;
  const out = [`${p.from} \u2192 ${p.to}: ${p.carried.length} of ${total} carried over`];
  if (!p.repos.includes(p.to))
    out.push(`No code on the map has \`repo: ${p.to}\` yet. If it should, check the spelling. ${repos}`);
  out.push("");
  if (p.toDecide.length) {
    out.push(`Nobody has decided (${p.toDecide.length}). Ask before you build the screen each one is on:`);
    for (const d of p.toDecide)
      out.push(`  ${d.gap.question} ${sidesText(d)}${d.gap.route_to ? `  [ask ${d.gap.route_to}]` : ""}`);
    out.push("");
  }
  if (p.wrong.length || p.knownFalse.length) {
    out.push(`Known false in ${p.from}. The new system shouldn't copy these:`);
    for (const w of p.wrong)
      out.push(`  ${wrongSentence(g, w).replace(/`/g, "")}`);
    for (const k of p.knownFalse)
      out.push(`  ${k.code.title} does not ${verb(k.edge)} ${k.node.title}. ${k.edge.note ?? ""}`);
    out.push("");
  }
  if (p.missing.length) {
    out.push(`Not carried over yet (${p.missing.length}):`);
    for (const r of p.missing)
      out.push(`  ${t(r.node)}: in ${p.from} by ${names2(r.from)}`);
    out.push("");
  }
  if (p.thirdParties.length)
    out.push(`Third parties ${p.from} depends on and ${p.to} does not: ${names2(p.thirdParties)}`, "");
  if (p.carried.length) {
    out.push(`Carried over (${p.carried.length}):`);
    for (const r of p.carried)
      out.push(`  ${t(r.node)}: ${names2(r.from)} \u2192 ${names2(r.to)}`);
    out.push("");
  }
  if (p.added.length) {
    out.push(`Only in ${p.to} (${p.added.length}):`);
    for (const r of p.added)
      out.push(`  ${t(r.node)}: ${names2(r.to)}`);
    out.push("");
  }
  out.push(`This compares what the map records, not the two systems. A test that passes on both is what shows they do the same.`);
  return out.join("\n").trimEnd();
}

// dist/src/drift.js
import { execFileSync as execFileSync5 } from "node:child_process";
function noHistory(codeDir) {
  try {
    execFileSync5("git", ["-C", codeDir, "rev-parse", "HEAD"], { stdio: "ignore" });
    return void 0;
  } catch {
    return `${codeDir} has no git history, so there is nothing to compare the map with. If the code isn't in git yet, commit it as it is now (\`git init\`, then one commit); changes show from there.`;
  }
}
var log = (codeDir, range) => execFileSync5("git", ["-C", codeDir, "log", range, "--relative", "--name-only", "--format=%x01%cs"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).split("").filter((b) => b.trim()).map((b) => {
  const [date, ...files] = b.split("\n").map((s) => s.trim()).filter(Boolean);
  return { date, files };
});
var commitsSince = (codeDir, since) => log(codeDir, `--since=${since}T00:00:00`);
function changedSince(codeDir, commit) {
  const git3 = (...args) => execFileSync5("git", ["-C", codeDir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
  const works = (...args) => {
    try {
      git3(...args);
      return true;
    } catch {
      return false;
    }
  };
  if (!works("cat-file", "-e", `${commit}^{commit}`))
    return void 0;
  const files = git3("diff", "--relative", "--name-only", "--no-renames", "-z", commit, "HEAD").split("\0").filter(Boolean);
  if (works("merge-base", "--is-ancestor", commit, "HEAD"))
    return { files, commits: files.length ? log(codeDir, `${commit}..HEAD`) : [] };
  const refs = git3("for-each-ref", `--contains=${commit}`, "--format=%(refname:lstrip=2)", "refs/heads", "refs/remotes").split("\n").map((r) => r.trim());
  return { files, commits: [], elsewhere: [...new Set(refs.filter((r) => r && !r.endsWith("/HEAD")).map((r) => r.replace(/^origin\//, "")))] };
}
function once2(fn) {
  const had = /* @__PURE__ */ new Map();
  return (key2) => {
    if (!had.has(key2))
      had.set(key2, fn(key2));
    return had.get(key2);
  };
}
function drift(g, commitsIn, repoName, sinceIn = () => void 0) {
  const commitsFor = once2(commitsIn), sinceCommit = once2(sinceIn);
  const dated = [];
  const undated = [];
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName)
      continue;
    const globs = fieldList(n, "paths");
    if (!globs.length)
      continue;
    const at = checkedAt(n);
    if (at)
      dated.push({ node: n, since: at.day, at: at.commit, globs });
    else
      undated.push(n);
  }
  const changed = [];
  const unknown = [];
  const row = (d, files, hits, elsewhere) => {
    const rests = g.edgesOf(d.node.id).filter((e) => e.from === d.node.id && e.status !== "contradicted").map((e) => g.byId.get(e.to)).filter((n) => n.type !== "implementation" && n.type !== "integration");
    changed.push({ node: d.node, since: d.since, ...d.at ? { at: d.at } : {}, ...elsewhere ? { elsewhere } : {}, commits: hits.length, last: hits[0]?.date, files, rests, steps: stepsTouched(g, files, field(d.node, "repo") ?? repoName) });
  };
  const byDay = dated.filter((d) => !d.at);
  const commits = byDay.length ? commitsFor(byDay.map((d) => d.since).sort()[0]) : [];
  for (const d of byDay) {
    const hits = commits.filter((c) => c.date > d.since && c.files.some((f) => matchesAny(f, d.globs)));
    if (hits.length)
      row(d, [...new Set(hits.flatMap((c) => c.files.filter((f) => matchesAny(f, d.globs))))].sort(), hits);
  }
  for (const d of dated) {
    if (!d.at)
      continue;
    const since = sinceCommit(d.at);
    if (!since)
      unknown.push({ node: d.node, at: d.at });
    else {
      const files = since.files.filter((f) => matchesAny(f, d.globs)).sort();
      if (files.length)
        row(d, files, since.commits.filter((c) => c.files.some((f) => files.includes(f))), since.elsewhere);
    }
  }
  const again = [];
  let readings = 0;
  for (const u of g.ofType("use_case")) {
    const r = u.reading;
    if (!r)
      continue;
    const places = stepsOf(u).filter((s) => s.read).flatMap((s) => s.code).map(refOf).filter((p) => !!p && (!repoName || p.repo === repoName));
    const files = [...new Set(places.map((p) => p.path))];
    if (!files.length)
      continue;
    const repos = [...new Set(places.map((p) => p.repo))], at = r.commits[repos[0]];
    const since = at ? sinceCommit(at) : void 0;
    if (at && !since) {
      unknown.push({ node: u, at });
      continue;
    }
    readings++;
    const moved = since ? since.files : r.on ? commitsFor(r.on).filter((c) => c.date > r.on).flatMap((c) => c.files) : [];
    const hit = files.filter((f) => moved.includes(f)).sort();
    if (hit.length)
      again.push({ useCase: u, on: r.on, ...at ? { at } : {}, files: hit, steps: stepsTouched(g, hit, repoName).filter((s) => s.useCase === u) });
  }
  const first2 = (n) => n.status === "confirmed" ? 0 : 1;
  changed.sort((a, b) => first2(a.node) - first2(b.node) || b.commits - a.commits || a.node.title.localeCompare(b.node.title));
  return { again: again.sort((a, b) => b.files.length - a.files.length || a.useCase.title.localeCompare(b.useCase.title)), readings, changed, undated: undated.sort((a, b) => first2(a) - first2(b) || a.title.localeCompare(b.title)), unknown, checked: dated.length - unknown.length };
}
function driftText(g, d) {
  const t = (n) => g.trust(n.id) === "read" ? n.title : `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`;
  const some2 = (names2) => `${names2.slice(0, 10).join(", ")}${names2.length > 10 ? `, and ${names2.length - 10} more` : ""}`;
  const row = (r, how) => [
    `${t(r.node)}  ${r.node.id}`,
    `  ${how}`,
    `  ${r.files.slice(0, 5).join(", ")}${r.files.length > 5 ? `, and ${r.files.length - 5} more` : ""}`,
    ...r.rests.length ? [`  Re-check what rests on it: ${r.rests.map(t).join("; ")}`] : [],
    ...r.steps.length ? [`  Steps in those files: ${r.steps.map(touchedLine).join("; ")}`] : []
  ].join("\n");
  const elsewhere = d.changed.filter((r) => r.elsewhere);
  const since = d.changed.filter((r) => !r.elsewhere);
  const out = [];
  if (d.again.length) {
    out.push(`Read these again: the code isn't what it was when they were read (${d.again.length} of ${d.readings}):`);
    for (const r of d.again)
      out.push([`${r.useCase.title}  ${r.useCase.id}`, `  read ${r.on}${r.at ? ` at ${r.at}` : ""}; changed since: ${some2(r.files)}`, ...r.steps.map((s) => `  ${s.app ? `${s.app.title}: ` : ""}${stepLabel(s.step)}`)].join("\n"));
  } else if (d.readings)
    out.push(`No use case has to be read again: none of the code behind them has changed (${d.readings} compared).`);
  if (!d.checked) {
    if (d.readings && !d.unknown.length)
      return out.join("\n\n");
    out.push(d.unknown.length ? "Nothing was compared." : d.undated.length ? "Nothing was compared: no code on the map says when it was last checked against the code (`review.verified_at`), so there is no day to look from. A survey writes that day on the code it reads." : "Nothing was compared: no code on the map with `paths` is in this repo.");
  } else if (!d.changed.length)
    out.push(`No code has changed since it was last checked (${d.checked} compared).`);
  if (since.length) {
    out.push(`Code changed since the map was last checked against it (${since.length} of ${d.checked}):`);
    for (const r of since)
      out.push(row(r, `checked ${r.since}${r.at ? ` at ${r.at}` : ""}${r.commits ? `; ${r.commits} commit${r.commits === 1 ? "" : "s"} since, latest ${r.last}` : ""}`));
  }
  if (elsewhere.length) {
    out.push(`Read from another copy of the code, and different in this one (${elsewhere.length} of ${d.checked}). What the map says about it may not hold here:`);
    for (const r of elsewhere)
      out.push(row(r, `read ${r.since} at ${r.at}${r.elsewhere.length ? `, which is on ${r.elsewhere.slice(0, 3).join(", ")}` : ""} and not in this copy`));
  }
  if (d.unknown.length) {
    out.push(`Not compared, read at a commit this repo doesn't have (${d.unknown.length}): ${some2(d.unknown.map((u) => `${t(u.node)} at ${u.at}`))}
Fetch the whole history if this is a shallow clone, or the branch it was read from. If that branch was squashed when it was merged, write the merged commit instead. When the map covers several repos, \`--repo\` keeps it to this one.`);
  }
  if (d.undated.length)
    out.push(`Not compared, with no \`review.verified_at\` (${d.undated.length}): ${some2(d.undated.map(t))}`);
  return out.join("\n\n");
}

// dist/src/init.js
import { existsSync as existsSync6, mkdirSync as mkdirSync4, writeFileSync as writeFileSync6 } from "node:fs";
import { basename as basename3, join as join10, resolve as resolve4 } from "node:path";
var readme = (name2) => `# ${name2}

An [Orbit](https://github.com/cooperbrandon1/orbit) knowledge repo: what the business needs, who it is for, and the code, databases and servers that deliver it.

\`\`\`
orbit.config.yaml   name, and any extra node or link types
nodes/<type>/       one YAML file per node
read/               what the code does, as last read. Written by the survey skill, never by hand
gaps/               what to decide, guesses at why, questions, and their answers
transcripts/        what people said in interviews, word for word; the source behind each claim
sessions/           where each interview stands, so the next one can pick up
\`\`\`

Start with an app: in Claude Code, install the plugin and ask it to read the app's code onto the map. It reads what the app does, and asks people only what the code can't settle.

\`\`\`
/plugin marketplace add cooperbrandon1/orbit
/plugin install orbit@orbit
\`\`\`

Check it with \`orbit validate\`, see it with \`orbit viz --out map.html\`.
`;
var claudeMd = (name2) => `# ${name2} (Orbit knowledge repo)

This folder is an Orbit knowledge repo, not code. Use the Orbit plugin's skills here:

- **knowledge-survey** to read an app's code onto the map: what people do in it, the rules it follows, and the places where it goes against what somebody said. Also when \`orbit drift\` says to read something again.
- **knowledge-interview** when someone wants to answer what is waiting on them, talk through how something should work, pastes answers copied from the map, or picks up an unfinished interview. Check \`sessions/\` first.
- **knowledge-import** to read existing documents onto the map as Unreviewed knowledge, each claim citing its document and the day it was last edited.
- **knowledge-answer** for questions about the business or system.
- **knowledge-check** to test a requirement or planned change against the rules.
- **knowledge-rewrite** to build the new version of an app from the map, one use case at a time.

Rules: \`read/\` is what the code does, and only a survey writes there. What people said stays as they said it: never change it, never pick a side for somebody, never mark anything confirmed and never add a reviewer. \`orbit answer\` only writes down what a person has just told you. Run \`orbit validate\` before committing.
`;
function initRepo(dir, name2) {
  const root = resolve4(dir);
  const title = name2 ?? basename3(root);
  const created = [], kept2 = [];
  mkdirSync4(root, { recursive: true });
  const file = (rel, text5) => {
    const p = join10(root, rel);
    if (existsSync6(p))
      return kept2.push(rel);
    mkdirSync4(join10(p, ".."), { recursive: true });
    writeFileSync6(p, text5);
    created.push(rel);
  };
  file("orbit.config.yaml", `name: ${JSON.stringify(title)}
`);
  for (const d of ["nodes", "read", "gaps", "transcripts", "sessions"]) {
    if (existsSync6(join10(root, d)))
      kept2.push(`${d}/`);
    else
      file(`${d}/.gitkeep`, "");
  }
  file("README.md", readme(title));
  file("CLAUDE.md", claudeMd(title));
  file(".gitattributes", "read/** linguist-generated=true\n");
  file(".gitignore", "orbit-map.html\nnode_modules/\n.orbit/local.yaml\n");
  return { root, created, kept: kept2 };
}
function initText(r) {
  const lines = [`Knowledge repo at ${r.root}`];
  if (r.created.length)
    lines.push("", "Created:", ...r.created.map((f) => `  ${f}`));
  if (r.kept.length)
    lines.push("", "Already there, left alone:", ...r.kept.map((f) => `  ${f}`));
  lines.push("", r.created.length ? "Next: commit it, then ask Claude to read one of your apps onto the map." : "Nothing to do.");
  return lines.join("\n");
}

// dist/src/cli.js
var HELP = `orbit: a knowledge map for software teams, kept as YAML in git.
Connects what the business needs to the code and infrastructure that deliver it.

Usage: orbit <command> [knowledge-dir] [options]   (knowledge-dir defaults to .)

  init [dir] [--name <name>]     Start a knowledge repo: config, folders, README. Never overwrites.
  validate                       Check every node, link, reading and question. Exits 1 on errors.
  coverage                       What has been read from the code, what people have said, and what is left to decide.
  trace <id|name> [--down]       Paths from a node up to personas and objectives (or what it is built on).
  context <id|name|path>...      Markdown for an agent: what the code does, what it should do and why, what nobody has
                                 decided, and what is known false.
  affected <file>... [--from-git <base> --code-dir <dir>] [--repo <name>] [--markdown]
                                 What a code change touches. --markdown writes a pull request comment.
  diff --base <ref> [--actor <user>] [--approved-by <user,user>]
                                 Review rules across a change to the knowledge repo. Exits 1 on violations.
                                 --approved-by: who approved the pull request; named reviewers must be among them.
  survey --code-dir <dir> [--repo <name>] [--under <folder>] [--schema <database>=<file>]... [--strict]
                                 A code repo held up against the map: what to look for in it, what hasn't been read,
                                 what the map gets wrong about it, and the code the map does not know.
                                 --schema: what a database is made of, as a file or a folder: the SQL that makes its
                                 tables and procedures, or a list like table,column. Shows code that writes to a column
                                 that is gone, procedures no step lists, and what triggers do that a step leaves out.
                                 --strict exits 1 when a code node's paths match no file, or (with --repo) the map names a
                                 file, symbol or table the code doesn't have.
  parity --from <repo> --to <repo>
                                 For a rewrite: the use cases and rules one system covers that another does not yet.
  drift --code-dir <dir> [--repo <name>]
                                 What to read again: code changed since it was read, or read from another copy and
                                 different in this one. Reads git; writes nothing.
  similar [--base <ref>] [--limit <n>] [--markdown]
                                 Things that may be written twice, and rules on the same use case to read together.
                                 --base: only pairs that include something this change added or edited.
                                 --markdown writes a pull request comment (empty when there is nothing to ask).
  calls [--limit <n>]            Requests code makes (\`calls\`) matched to routes other code serves (\`endpoints\`), across
                                 repos: possible connections to ask a person about, and calls nothing on the map serves.
                                 Read-only. --json gives the \`depends_on\` link to write when a person says yes.
  merge <old-id> <kept-id> [--by <user>]
                                 After a person says two nodes are the same: keep one, move links and questions to it,
                                 and record what it replaces. Confirms nothing.
  distinct <id> <id> --reason "<how they differ>" [--by <user>]
                                 After a person says two similar nodes are different: record it on both, so
                                 \`similar\` stops asking.
  answer <question> --by <person> (--option <n> | --yes | --says "<words>") [--why "<reason>"]
  answer --from <file>           Write down what somebody answered: the side they picked, a yes to the guess at why, or
                                 their own words. A pick that changes a rule changes the rule. --from takes a block of
                                 answers copied from the page (- reads it from the terminal). Records what a person
                                 said, never what an agent thinks.
  confirm <id> --by <user> [--link <type>><to>]
                                 A person checked someone else's claim and it is right. --link: one of its links.
  override <id> --by <user> --reason "<why my word is enough>" [--set <field>=<text>]...
                                 A person says it is wrong and gives the right version, or vouches for it on their
                                 own word. Single source, stamped with their name and the day.
  reject <id> --by <user> --reason "<why it is wrong>" [--link <type>><to>]
                                 A person says it is wrong and nothing replaces it. Known false, stamped. With --link,
                                 a link that isn't there yet is added known false (a call match someone said no to).
                                 These three write the node's file and print the commit message. They run for a
                                 person's own action, never on an agent's judgment.
  search <words>                 Find nodes. What has every word comes first, then the closest, each with the words it
                                 doesn't mention.
  agenda [topic|id] [--for <person>] [--category business|technical] [--limit <n>]
                                 For an interview: everything worth asking, what holds up work first.
  gaps [--for <person>] [--category business|technical] [--limit <n>]
                                 What somebody is waiting on: what to decide, the guesses at why, and what the code
                                 doesn't say. Sorted by who can answer: business (how people work) or technical (how
                                 it is built and where it runs). --for: theirs, and the ones nobody is named for.
  servers                        Every server and the apps and code that run on it.
  databases                      Every database and the apps and code that use it.
  data [concept]                 Which code reads and writes each kind of business data, by database: what apps share
                                 through data rather than calls, and what is written in more than one place.
  shared                         Code built into more than one app, what it builds in, and the order to port it in.
  includes --code-dir <folder> [--repo <name>] [--map <address prefix>=<folder>]...
                                 Read what builds what in from the code's own lines, with no knowledge repo and no
                                 model: classic ASP includes, .vbproj/.csproj references, CreateObject. Prints only
                                 the lines and names, never other file content. --map says which folder an address in
                                 a virtual include points to (/includes=../Includes); without one it's a question.
  procs --schema <database>=<folder> [--from <procedure or table>]
                                 What calling a stored procedure, or saving to a table, sets off inside a SQL Server
                                 database, all the way down: the procedures and functions it runs, the triggers that
                                 fire, and every table read and changed. Read from the SQL itself, with no model.
  mcp [knowledge-dir|address]    The map as tools for a coding agent in any repo, over the Model Context Protocol. The
                                 plugins for Claude Code and Codex start it by themselves. It fetches the map from the
                                 knowledge repo and keeps it current, so nobody has to clone it.
  hook                           What the plugins run when an agent is about to change a file. It reads the coding tool's
                                 message from its input, and holds the edit once when the map has something on that file
                                 the agent hasn't looked at.
  blast <id|name>                What stops working if a server, database, third party, app or use case goes down,
                                 or shared code breaks, and what it relies on.
  viz [--out <file>] [--focus <id>] [--results <file>]...
                                 Write the map as one HTML file (default: orbit-map.html). What people pick on it is
                                 kept in their browser until they copy it out; \`answer --from\` takes the copy.
                                 --results: what automated tests last said about each use case, shown beside it and
                                 kept out of the map. One small JSON or YAML file per test run; docs/commands.md has
                                 its shape.

Options: --json for machine-readable output where it applies. --help.`;
var limitOf = (v) => v === void 0 ? void 0 : Math.max(0, Number(v) || 0);
function readSchemas(given) {
  const databases = /* @__PURE__ */ new Map();
  for (const x of given) {
    const [, db, path] = x.match(/^(?:database:)?([^=]+)=(.+)$/) ?? [];
    if (!db)
      return { databases, error: `--schema takes <database>=<file or folder>, like trade-desk-db=../databases/TradeDesk; got "${x}".` };
    if (!existsSync7(path))
      return { databases, error: `There is no schema at ${path}.` };
    const files = statSync4(path).isDirectory() ? readdirSync4(path, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => /\.(sql|csv|tsv|txt)$/i.test(f)).sort() : [""];
    if (!files.length)
      return { databases, error: `Nothing in ${path} is a schema: give it .sql, .csv, .tsv or .txt files.` };
    const text5 = (file) => {
      const raw = readFileSync8(file);
      return raw[0] === 255 && raw[1] === 254 ? raw.toString("utf16le") : raw.toString("utf8");
    };
    databases.set(`database:${db}`, readDatabase(files.map((f) => ({ path: f || path.split(/[\\/]/).pop(), text: text5(f ? join11(path, f) : path) }))));
  }
  return { databases };
}
function procsCommand(given, from2, asJson) {
  const { databases, error } = readSchemas(given);
  const [first2] = databases;
  if (error || !first2 || databases.size > 1) {
    console.error(error ?? "procs needs one --schema <database>=<folder>: the SQL of its procedures and triggers, like trade-desk-db=../databases/TradeDesk.");
    return 2;
  }
  const [id, db] = first2;
  if (!from2) {
    console.log(asJson ? JSON.stringify(db.code, null, 2) : databaseText(db));
    return 0;
  }
  const f = follow(db, from2);
  if (!f) {
    console.error(`No procedure, trigger or table called ${from2} is in there.`);
    return 1;
  }
  console.log(asJson ? JSON.stringify({ ...f, code: f.code.map((c) => ({ name: c.name, kind: c.kind, file: c.file })) }, null, 2) : followText(from2, f, id.replace(/^database:/, "")));
  return 0;
}
function runReader(codeDir, repoName, known, maps2) {
  const name2 = (d) => resolve5(d).split(/[\\/]/).filter(Boolean).pop() ?? d;
  const repo = repoName ?? name2(codeDir);
  const notes = [];
  const folders = /* @__PURE__ */ new Map([[repo, codeDir]]);
  const virtual = [];
  const add = (prefix, r, dir) => {
    if (r !== repo)
      folders.set(r, dir);
    const i = virtual.findIndex((v) => v.prefix.toLowerCase() === prefix.toLowerCase());
    if (i >= 0)
      virtual[i] = { prefix, repo: r };
    else
      virtual.push({ prefix, repo: r });
  };
  for (const [prefix, r] of Object.entries(known)) {
    const dir = r === repo ? codeDir : join11(dirname4(resolve5(codeDir)), r);
    if (r === repo || existsSync7(dir) && statSync4(dir).isDirectory())
      add(prefix, r, dir);
    else
      notes.push(`${prefix} is ${r} (orbit.config.yaml), but there's no ${r} folder next to ${codeDir}. Copy it there, or rerun with --map ${prefix}=<folder>.`);
  }
  for (const m of maps2) {
    const i = m.indexOf("=");
    if (i < 1)
      return { notes, error: `--map takes <address>=<folder>, like /includes=../Includes; got "${m}".` };
    const dir = m.slice(i + 1);
    add("/" + m.slice(0, i).replace(/^\/+|\/+$/g, ""), resolve5(dir) === resolve5(codeDir) ? repo : name2(dir), dir);
  }
  const files = [];
  for (const [r, d] of folders) {
    if (!existsSync7(d) || !statSync4(d).isDirectory())
      return { notes, error: `${d} is not a folder.` };
    for (const path of listCodeFiles(d))
      if (readable(path))
        files.push({ repo: r, path, text: readFileSync8(join11(d, path), "latin1") });
  }
  return { report: readIncludes(repo, files, virtual), notes };
}
function includesCommand(codeDir, repoName, known, maps2, asJson) {
  if (!codeDir) {
    console.error("includes needs --code-dir <folder>: the code to read. Add --map /includes=<folder> for each address a virtual include uses.");
    return 2;
  }
  const r = runReader(codeDir, repoName, known, maps2);
  if (r.error) {
    console.error(r.error);
    return 2;
  }
  console.log(asJson ? JSON.stringify({ ...r.report, notes: r.notes }, null, 2) : [includesText(r.report), ...r.notes].join("\n"));
  return 0;
}
function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      down: { type: "boolean" },
      markdown: { type: "boolean" },
      out: { type: "string", short: "o" },
      focus: { type: "string" },
      results: { type: "string", multiple: true },
      base: { type: "string" },
      actor: { type: "string" },
      "approved-by": { type: "string" },
      to: { type: "string" },
      from: { type: "string" },
      strict: { type: "boolean" },
      for: { type: "string" },
      category: { type: "string" },
      name: { type: "string" },
      repo: { type: "string" },
      "from-git": { type: "string" },
      "code-dir": { type: "string" },
      limit: { type: "string" },
      under: { type: "string" },
      by: { type: "string" },
      reason: { type: "string" },
      set: { type: "string", multiple: true },
      link: { type: "string" },
      option: { type: "string" },
      yes: { type: "boolean" },
      says: { type: "string" },
      why: { type: "string" },
      on: { type: "string" },
      schema: { type: "string", multiple: true },
      /** From when the page had a mode to try its buttons in. They always work now. */
      "demo-calls": { type: "boolean" },
      dir: { type: "string", short: "C" },
      map: { type: "string", multiple: true },
      version: { type: "boolean", short: "v" }
    }
  });
  if (values.version) {
    const pkg = JSON.parse(readFileSync8(new URL("../../package.json", import.meta.url), "utf8"));
    console.log(pkg.version);
    return 0;
  }
  const [cmd, ...rest] = positionals;
  if (!cmd || values.help) {
    console.log(HELP);
    return cmd ? 0 : 1;
  }
  const isKnowledgeDir = (p) => existsSync7(join11(p, "nodes")) || existsSync7(join11(p, "orbit.config.yaml")) || existsSync7(join11(p, "orbit.config.yml"));
  if (cmd === "includes") {
    const known2 = values.dir && existsSync7(values.dir) ? load(values.dir).config.web_addresses : {};
    return includesCommand(values["code-dir"] ?? rest[0], values.repo, known2, values.map ?? [], !!values.json);
  }
  if (cmd === "procs")
    return procsCommand(values.schema ?? [], values.from ?? rest[0], !!values.json);
  if (cmd === "init") {
    console.log(initText(initRepo(values.dir ?? rest[0] ?? ".", values.name)));
    return 0;
  }
  let dir = values.dir ?? ".";
  let args = rest;
  if (!values.dir && rest.length && isKnowledgeDir(rest[0])) {
    dir = rest[0];
    args = rest.slice(1);
  }
  if (!isKnowledgeDir(dir)) {
    const meant = values.dir ?? (rest.length && existsSync7(rest[0]) && statSync4(rest[0]).isDirectory() ? rest[0] : dir);
    const initCmd = meant === "." ? "orbit init" : `orbit init ${meant}`;
    console.error(`${resolve5(meant)} is not an Orbit knowledge repo: it has no orbit.config.yaml or nodes/ folder.
Run \`${initCmd}\` to start one there, or pass the folder that holds your knowledge.`);
    return 2;
  }
  const repo = load(dir);
  const g = new Graph(repo);
  const print = (s) => console.log(s);
  const json = (o) => console.log(JSON.stringify(o, null, 2));
  const category = CATEGORIES.find((c) => c.id === values.category)?.id;
  const known = !values.category || !!category;
  const badCategory = `--category is business or technical; got "${values.category}".`;
  const about = (text5, show) => {
    const found2 = named(g, text5);
    if (found2.length > 1) {
      console.error(`"${text5}" could be ${found2.map((n) => `${n.title} (${n.id})`).join(" or ")}. Give the id.`);
      return 1;
    }
    show(found2[0]?.id ?? text5);
    return found2.length ? 0 : 1;
  };
  switch (cmd) {
    case "validate": {
      const ps = validate(repo);
      if (values.json)
        json(ps);
      else {
        const errors = ps.filter((p) => p.level === "error"), warnings = ps.filter((p) => p.level === "warning");
        for (const p of [...errors, ...warnings])
          print(`${p.level === "error" ? "error  " : "warning"} ${p.file ?? ""}${p.id ? ` (${p.id})` : ""}: ${p.message}`);
        print(`${repo.nodes.length} nodes, ${g.edges.length} links: ${errors.length} error(s), ${warnings.length} warning(s).`);
      }
      return hasErrors(ps) ? 1 : 0;
    }
    case "coverage":
      values.json ? json(coverage(g)) : print(coverageText(g));
      return 0;
    case "trace":
      if (!args[0])
        return usage("trace needs a node id or name.");
      return about(args.join(" "), (id) => print(traceText(g, id, values.down)));
    case "context": {
      if (!args.length)
        return usage("context needs node ids or file paths.");
      const ids = lookUp(g, args, { repo: values.repo });
      print(contextMarkdown(g, ids.length ? ids : args));
      return ids.length ? 0 : 1;
    }
    case "affected": {
      let files = args;
      if (values["from-git"])
        files = changedFiles(values["code-dir"] ?? ".", values["from-git"]);
      const a = affected(g, files, values.repo);
      if (values.json)
        json({ ...a, code: a.code.map((c) => ({ id: c.node.id, files: c.files })), delivered: a.delivered.map((n) => n.id), later: a.later.map((h) => ({ id: h.node.id, after: h.beside.id })), dependents: a.dependents.map((d) => ({ id: d.node.id, on: d.on.id, calls: d.calls })), toDecide: a.toDecide.map((d) => d.gap.id), wrong: a.wrong.map((w) => ({ code: w.code.id, ref: w.ref, rule: w.rule?.id, does: w.does, should: w.should })), reached: a.reached.map((n) => n.id), personas: a.personas.map((n) => n.id), objectives: a.objectives.map((n) => n.id), governedBy: a.governedBy.map((n) => n.id) });
      else if (values.markdown) {
        const md = affectedMarkdown(g, a);
        if (values.out)
          write(values.out, md);
        else
          print(md);
      } else
        print(affectedText(g, a));
      return 0;
    }
    case "diff": {
      if (!values.base)
        return usage("diff needs --base <ref>.");
      const approved = values["approved-by"];
      const r = diffAgainst(dir, values.base, values.actor, approved === void 0 ? void 0 : approved.split(",").map((x) => x.trim()).filter(Boolean));
      values.json ? json(r) : print(diffText(r));
      return hasErrors(r.problems) ? 1 : 0;
    }
    case "survey": {
      if (!values["code-dir"])
        return usage("survey needs --code-dir <dir>: the code repo to hold up against the map.");
      const files = listCodeFiles(values["code-dir"]);
      const s = survey(g, files, values.repo, values.under);
      s.copy = copyOf(values["code-dir"], today());
      const { databases, error } = readSchemas(values.schema ?? []);
      if (error)
        return usage(error);
      for (const id of databases.keys())
        if (!g.byId.has(id))
          return usage(`--schema names ${id.slice("database:".length)}, and there is no ${id} on the map.`);
      const schemas = new Map([...databases].map(([id, d]) => [id, d.schema]));
      if (values.repo) {
        const texts = new Map(sourceFiles(g, values.repo, files).map((f) => [f, readFileSync8(join11(values["code-dir"], f), "utf8")]));
        s.broken = [...brokenSources(g, values.repo, files, (f) => texts.get(f)), ...brokenTables(g, values.repo, (f) => texts.get(f), schemas)];
      }
      if (schemas.size) {
        const code = files.filter((f) => /\.(asp|aspx|ascx|inc|vb|vbs|cs|cls|bas|frm|js|ts|sql|php|java|py)$/i.test(f) && (!s.under || f.startsWith(s.under)));
        const texts = code.map((path) => ({ path, text: readFileSync8(join11(values["code-dir"], path), "latin1") }));
        s.notThere = notInDatabase([...schemas.values()], texts.map(({ path, text: text5 }) => ({ path, uses: sqlWrites(text5) })));
        const steps = g.ofType("use_case").map((u) => ({ id: u.id, steps: stepsOf(u).filter((x) => x.read) }));
        s.unsaid = unsaid(databases, steps);
        const listed2 = steps.flatMap((u) => u.steps.flatMap((x) => x.code.map((c) => c.toLowerCase())));
        s.procs = [...databases.values()].flatMap((d) => [...procsNamed(d, texts)].map(([c, at]) => ({ name: c.name, at }))).filter((p) => !listed2.some((c) => c.split(/[/#]/).pop().replace(/\.sql$/, "").split(".").pop() === p.name.toLowerCase().split(".").pop()));
      }
      const reader = runReader(values["code-dir"], values.repo, repo.config.web_addresses, values.map ?? []);
      if (values.json) {
        const ids = (ns) => ns.map((n) => n.id);
        json({ ...s, wanting: { useCases: ids(s.wanting.useCases), rules: ids(s.wanting.rules) }, unread: ids(s.unread), gone: s.gone.map((x) => ({ id: x.node.id, paths: x.paths })), broken: (s.broken ?? []).map((b) => ({ id: b.node.id, source: b.source, problem: b.problem })), mapped: s.mapped.map((x) => ({ id: x.node.id, files: x.files, traces: x.traces })), noPaths: ids(s.noPaths), includes: reader.report ?? null, includeNotes: reader.error ? [reader.error, ...reader.notes] : reader.notes });
      } else {
        print(surveyText(g, s));
        print(["", "What builds what in, read from the code's own lines:", "", reader.report ? includesText(reader.report) : "", ...reader.error ? [reader.error] : [], ...reader.notes].join("\n"));
      }
      return values.strict && (s.gone.length || s.broken?.length) ? 1 : 0;
    }
    case "parity": {
      if (!values.from || !values.to)
        return usage("parity needs --from <repo> and --to <repo>, as named in the `repo` field of code nodes.");
      const p = parity(g, values.from, values.to);
      if (values.json) {
        const rows = (rs) => rs.map((r) => ({ id: r.node.id, from: r.from.map((n) => n.id), to: r.to.map((n) => n.id) }));
        json({ from: p.from, to: p.to, carried: rows(p.carried), missing: rows(p.missing), added: rows(p.added), toDecide: p.toDecide.map((d) => d.gap.id), wrong: p.wrong.map((w) => ({ code: w.code.id, ref: w.ref, does: w.does, should: w.should })), knownFalse: p.knownFalse.map((k) => ({ from: k.code.id, to: k.node.id, type: k.edge.type, note: k.edge.note })), thirdParties: p.thirdParties.map((n) => n.id) });
      } else
        print(parityText(g, p));
      return p.repos.includes(p.from) ? 0 : 1;
    }
    case "drift": {
      if (!values["code-dir"])
        return usage("drift needs --code-dir <dir>: the code repo whose history to read.");
      const codeDir = values["code-dir"];
      const none = noHistory(codeDir);
      if (none) {
        console.error(none);
        return 2;
      }
      const d = drift(g, (since) => commitsSince(codeDir, since), values.repo, (commit) => changedSince(codeDir, commit));
      if (values.json)
        json({ again: d.again.map((r) => ({ useCase: r.useCase.id, on: r.on, at: r.at, files: r.files, steps: r.steps.map((s) => s.step.id) })), checked: d.checked, changed: d.changed.map((r) => ({ id: r.node.id, since: r.since, at: r.at, elsewhere: r.elsewhere, commits: r.commits, last: r.last, files: r.files, rests: r.rests.map((n) => n.id), steps: r.steps.map((s) => ({ useCase: s.useCase.id, step: s.step.id })) })), undated: d.undated.map((n) => n.id), unknown: d.unknown.map((u) => ({ id: u.node.id, at: u.at })) });
      else
        print(driftText(g, d));
      return 0;
    }
    case "similar": {
      const touched = values.base ? touchedBetween(loadFrom(gitSource(dir, values.base), dir), repo) : void 0;
      const s = similar(g, touched, limitOf(values.limit) ?? 10);
      if (values.json)
        json(s);
      else if (values.markdown) {
        const md = similarMarkdown(g, s);
        if (values.out)
          write(values.out, md);
        else if (md)
          print(md);
      } else
        print(similarText(g, s));
      return 0;
    }
    case "calls": {
      const r = matchCalls(g, limitOf(values.limit) ?? 20);
      if (values.json) {
        const call = (c) => ({ call: c.route.text, at: c.at, host: c.host });
        json({
          candidates: r.candidates.map((c) => ({ from: c.from, to: c.to, ...call(c.call), endpoint: c.endpoint.text, reasons: c.reasons, link: proposedLink(g, c) })),
          unknown: r.unknown.map((u) => ({ from: u.from, ...call(u.call) })),
          tooCommon: r.tooCommon.map((x) => ({ from: x.from, ...call(x.call), matches: x.matches })),
          linked: r.linked.map((l) => ({ from: l.from, to: l.to, ...call(l.call), endpoint: l.endpoint.text, status: l.status })),
          rejected: r.rejected
        });
      } else
        print(callsText(g, r));
      return 0;
    }
    case "merge":
    case "distinct": {
      if (args.length !== 2)
        return usage(`${cmd} needs two node ids.`);
      try {
        const r = cmd === "merge" ? merge(dir, args[0], args[1], { by: values.by }) : distinct(dir, args[0], args[1], values.reason ?? "", values.by);
        print(writeText(r));
        return 0;
      } catch (e) {
        if (e instanceof MergeError) {
          console.error(e.message);
          return 1;
        }
        throw e;
      }
    }
    case "answer": {
      try {
        let w;
        if (values.from) {
          if (values.from !== "-" && !existsSync7(values.from))
            return usage(`There is no file at ${values.from}.`);
          w = answerFiles(dir, { block: readFileSync8(values.from === "-" ? 0 : values.from, "utf8") });
        } else {
          if (args.length !== 1)
            return usage("answer needs one question's id. `orbit gaps` lists them.");
          if (!values.by)
            return usage("answer needs --by <person>: who answered.");
          const option = values.option === void 0 ? void 0 : Number(values.option);
          if (option !== void 0 && !Number.isInteger(option))
            return usage(`--option is a number, counting from 1; got "${values.option}".`);
          w = answerFiles(dir, { id: args[0], given: { by: values.by, option, yes: values.yes, says: values.says, why: values.why, on: values.on } });
        }
        values.json ? json({ files: [...w.files.keys()], lines: w.lines, message: w.message, notify: w.notify }) : print(answerText(w));
        return 0;
      } catch (e) {
        if (e instanceof AnswerError) {
          console.error(e.message);
          return 1;
        }
        throw e;
      }
    }
    case "confirm":
    case "override":
    case "reject": {
      if (args.length !== 1)
        return usage(`${cmd} needs one node id.`);
      if (!values.by)
        return usage(`${cmd} needs --by <user>: the person making the call.`);
      try {
        const set = {};
        for (const kv of values.set ?? []) {
          const eq = kv.indexOf("=");
          if (eq <= 0)
            return usage(`--set takes <field>=<text>; got "${kv}".`);
          set[kv.slice(0, eq)] = kv.slice(eq + 1);
        }
        const call = cmd === "confirm" ? { kind: "confirm", by: values.by } : cmd === "override" ? { kind: "override", by: values.by, reason: values.reason ?? "", set } : { kind: "reject", by: values.by, reason: values.reason ?? "" };
        const r = stampFile(dir, args[0], call, { link: values.link ? parseLinkRef(values.link) : void 0 });
        values.json ? json({ file: r.file, message: r.message, notify: r.notify }) : print(stampText(r));
        return 0;
      } catch (e) {
        if (e instanceof StampError) {
          console.error(e.message);
          return 1;
        }
        throw e;
      }
    }
    case "search":
      if (!args.length)
        return usage("search needs words.");
      values.json ? json(search(g, args.join(" ")).map((h) => ({ id: h.node.id, title: h.node.title, score: h.score, missing: h.missing }))) : print(searchText(g, args.join(" ")));
      return 0;
    case "agenda":
      if (!known)
        return usage(badCategory);
      print(agendaMarkdown(g, args.join(" ") || void 0, values.for, limitOf(values.limit), category));
      return 0;
    case "databases":
      print(databasesText(g));
      return 0;
    case "data": {
      const show = (id) => {
        if (!values.json)
          return print(dataText(g, id));
        const touch = (t) => ({ id: t.node.id, apps: t.apps.map((a) => a.id), status: t.link.status, evidence: t.link.evidence, note: t.link.note });
        json(sharedData(g).filter((d) => !id || d.concept.id === id).map((d) => ({ id: d.concept.id, title: d.concept.title, apps: d.apps.map((a) => a.id), stores: d.stores.map((s) => ({ database: s.database?.id ?? null, writers: s.writers.map(touch), readers: s.readers.map(touch) })) })));
      };
      if (args.length)
        return about(args.join(" "), show);
      show();
      return 0;
    }
    case "servers":
      print(serversText(g));
      return 0;
    case "shared":
      values.json ? json(sharedCode(g).map((s) => ({ id: s.node.id, title: s.node.title, apps: s.apps.map((a) => ({ id: a.app.id, direct: a.direct })), belongsTo: s.belongsTo.map((n) => n.id), builds: s.builds.map((n) => n.id), calls: s.calls.map((n) => n.id), databases: s.databases.map((n) => n.id), knownFalse: s.knownFalse.map((e) => ({ type: e.type, to: e.to, note: e.note })), wrong: s.wrong.map((w) => ({ ref: w.ref, does: w.does, should: w.should })), order: s.order, cycle: s.cycle }))) : print(sharedText(g));
      return 0;
    case "blast":
      if (!args[0])
        return usage("blast needs a node id or name.");
      return about(args.join(" "), (id) => values.json ? json(blast(g, id)) : print(blastText(g, id)));
    case "gaps":
      if (!known)
        return usage(badCategory);
      values.json ? json(askedOf(waiting(g), { forPerson: values.for, category })) : print(gapsText(g, limitOf(values.limit), { forPerson: values.for, category }));
      return 0;
    case "viz": {
      const out = values.out ?? "orbit-map.html";
      if (values.focus && !g.byId.has(values.focus))
        return usage(`--focus names ${values.focus}, which isn't on the map.`);
      for (const f of values.results ?? [])
        if (!existsSync7(f))
          return usage(`There is no results file at ${f}. Run the tests first, or leave --results out.`);
      const read2 = (values.results ?? []).map((f) => readResults(g, readFileSync8(f, "utf8"), f));
      for (const n of read2.flatMap((r) => r.notes))
        console.error(n);
      const results = latest(read2.flatMap((r) => r.results));
      write(out, renderMap(g, { focus: values.focus, ...read2.length ? { results } : {} }));
      print(`Wrote ${out} (${repo.nodes.length} nodes${read2.length ? `, ${results.length} test result${results.length === 1 ? "" : "s"}` : ""}).`);
      return 0;
    }
    default:
      return usage(`Unknown command "${cmd}".`);
  }
}
function write(path, text5) {
  mkdirSync5(dirname4(path), { recursive: true });
  writeFileSync7(path, text5);
}
function usage(msg) {
  console.error(`${msg}

${HELP}`);
  return 2;
}
var stop2 = (e) => {
  console.error(`orbit: ${e.message}`);
  process.exitCode = 2;
};
var version = () => JSON.parse(readFileSync8(new URL("../../package.json", import.meta.url), "utf8")).version;
var [first, second] = process.argv.slice(2);
if (first === "mcp" && second !== "--help" && second !== "-h") {
  serve(version(), second).then(() => process.exit(0), stop2);
} else if (first === "hook" && second === void 0) {
  Promise.resolve().then(() => runHook(version())).catch(() => {
  });
} else {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    stop2(e);
  }
}
