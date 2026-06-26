import { s as sql, e as eq } from "../server.bundle.mjs";
import { B, C, a, b, d, f, D, h, i, E, j, F, I, M, N, l, O, m, P, n, Q, R, o, p, S, q, r, t, T, u, v, V, w, W, x, y, z, A, G, H, J, K, L, U, X, Y, Z, _, $, a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, aa, ab, ac, ad, ae, af, ag, ah, ai, aj, ak, al, am, an, ao, ap, aq, ar, as, at, au, av, aw, ax, ay, az, aA, aB, aC, aD, aE, aF, aG, aH, aI, aJ, aK, aL, aM, aN, aO, aP, aQ, aR, aS, aT, aU, aV, aW, aX, aY } from "../server.bundle.mjs";
import "tty";
import "util";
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
import "os";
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
  f as ConsoleLogWriter,
  D as DefaultLogger,
  h as DrizzleError,
  i as DrizzleQueryError,
  E as ExtraConfigBuilder,
  j as ExtraConfigColumns,
  F as FakePrimitiveParam,
  I as IsAlias,
  M as Many,
  N as Name,
  l as NoopLogger,
  O as One,
  m as OriginalName,
  P as Param,
  n as Placeholder,
  Q as QueryPromise,
  R as Relation,
  o as RelationTableAliasProxyHandler,
  p as Relations,
  S as SQL,
  q as Schema,
  r as StringChunk,
  t as Subquery,
  T as Table,
  u as TableAliasProxyHandler,
  v as TransactionRollbackError,
  V as View,
  w as ViewBaseConfig,
  W as WithSubquery,
  x as aliasedRelation,
  y as aliasedTable,
  z as aliasedTableColumn,
  A as and,
  G as applyMixins,
  H as arrayContained,
  J as arrayContains,
  K as arrayOverlaps,
  L as asc,
  U as avg,
  X as avgDistinct,
  Y as between,
  Z as bindIfParam,
  cosineDistance,
  _ as count,
  $ as countDistinct,
  a0 as createMany,
  a1 as createOne,
  a2 as createTableRelationsHelpers,
  a3 as desc,
  a4 as entityKind,
  eq,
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
