import { s as sql } from "../server.bundle.mjs";
import { B, C, a, b, d, e, D, f, h, E, i, F, I, M, N, j, O, l, P, m, Q, R, n, o, S, p, q, r, T, t, u, V, v, W, w, x, y, z, A, G, H, J, K, L, U, X, Y, Z, _, $, a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, aa, ab, ac, ad, ae, af, ag, ah, ai, aj, ak, al, am, an, ao, ap, aq, ar, as, at, au, av, aw, ax, ay, az, aA, aB, aC, aD, aE, aF, aG, aH, aI, aJ, aK, aL, aM, aN, aO, aP, aQ, aR, aS, aT, aU, aV, aW, aX, aY } from "../server.bundle.mjs";
import "tty";
import "util";
import "os";
import "path";
import "buffer";
import "string_decoder";
import "node:zlib";
import "node:events";
import "url";
import "node:path";
import "node:fs";
import "node:http";
import "crypto";
import "fs";
import "node:querystring";
import "node:buffer";
import "node:net";
import "stream";
import "node:url";
import "node:crypto";
import "events";
import "process";
import "net";
import "tls";
import "timers";
import "zlib";
import "node:process";
import "node:fs/promises";
import "node:os";
import "http";
import "https";
import "assert";
import "http2";
function toSql(value) {
  return JSON.stringify(value);
}
function l2Distance(column, value) {
  if (Array.isArray(value)) {
    return sql`${column} <-> ${toSql(value)}`;
  }
  return sql`${column} <-> ${value}`;
}
function l1Distance(column, value) {
  if (Array.isArray(value)) {
    return sql`${column} <+> ${toSql(value)}`;
  }
  return sql`${column} <+> ${value}`;
}
function innerProduct(column, value) {
  if (Array.isArray(value)) {
    return sql`${column} <#> ${toSql(value)}`;
  }
  return sql`${column} <#> ${value}`;
}
function cosineDistance(column, value) {
  if (Array.isArray(value)) {
    return sql`${column} <=> ${toSql(value)}`;
  }
  return sql`${column} <=> ${value}`;
}
function hammingDistance(column, value) {
  if (Array.isArray(value)) {
    return sql`${column} <~> ${toSql(value)}`;
  }
  return sql`${column} <~> ${value}`;
}
function jaccardDistance(column, value) {
  if (Array.isArray(value)) {
    return sql`${column} <%> ${toSql(value)}`;
  }
  return sql`${column} <%> ${value}`;
}
export {
  B as BaseName,
  C as Column,
  a as ColumnAliasProxyHandler,
  b as ColumnBuilder,
  d as Columns,
  e as ConsoleLogWriter,
  D as DefaultLogger,
  f as DrizzleError,
  h as DrizzleQueryError,
  E as ExtraConfigBuilder,
  i as ExtraConfigColumns,
  F as FakePrimitiveParam,
  I as IsAlias,
  M as Many,
  N as Name,
  j as NoopLogger,
  O as One,
  l as OriginalName,
  P as Param,
  m as Placeholder,
  Q as QueryPromise,
  R as Relation,
  n as RelationTableAliasProxyHandler,
  o as Relations,
  S as SQL,
  p as Schema,
  q as StringChunk,
  r as Subquery,
  T as Table,
  t as TableAliasProxyHandler,
  u as TransactionRollbackError,
  V as View,
  v as ViewBaseConfig,
  W as WithSubquery,
  w as aliasedRelation,
  x as aliasedTable,
  y as aliasedTableColumn,
  z as and,
  A as applyMixins,
  G as arrayContained,
  H as arrayContains,
  J as arrayOverlaps,
  K as asc,
  L as avg,
  U as avgDistinct,
  X as between,
  Y as bindIfParam,
  cosineDistance,
  Z as count,
  _ as countDistinct,
  $ as createMany,
  a0 as createOne,
  a1 as createTableRelationsHelpers,
  a2 as desc,
  a3 as entityKind,
  a4 as eq,
  a5 as exists,
  a6 as extractTablesRelationalConfig,
  a7 as fillPlaceholders,
  a8 as getColumnNameAndConfig,
  a9 as getOperators,
  aa as getOrderByOperators,
  ab as getTableColumns,
  ac as getTableLikeName,
  ad as getTableName,
  ae as getTableUniqueName,
  af as getViewName,
  ag as getViewSelectedFields,
  ah as gt,
  ai as gte,
  hammingDistance,
  aj as hasOwnEntityKind,
  ak as haveSameKeys,
  al as ilike,
  am as inArray,
  innerProduct,
  an as is,
  ao as isConfig,
  ap as isDriverValueEncoder,
  aq as isNotNull,
  ar as isNull,
  as as isSQLWrapper,
  at as isTable,
  au as isView,
  jaccardDistance,
  l1Distance,
  l2Distance,
  av as like,
  aw as lt,
  ax as lte,
  ay as mapColumnsInAliasedSQLToAlias,
  az as mapColumnsInSQLToAlias,
  aA as mapRelationalRow,
  aB as mapResultRow,
  aC as mapUpdateSet,
  aD as max,
  aE as min,
  aF as name,
  aG as ne,
  aH as noopDecoder,
  aI as noopEncoder,
  aJ as noopMapper,
  aK as normalizeRelation,
  aL as not,
  aM as notBetween,
  aN as notExists,
  aO as notIlike,
  aP as notInArray,
  aQ as notLike,
  aR as or,
  aS as orderSelectedFields,
  aT as param,
  aU as placeholder,
  aV as relations,
  sql,
  aW as sum,
  aX as sumDistinct,
  aY as textDecoder
};
