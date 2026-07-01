import { s as sql, e as eq, l as lte, a as and } from "../server.bundle.mjs";
import { B, C, b, d, f, h, D, i, j, E, m, F, I, M, N, n, O, o, P, p, Q, R, q, r, S, t, u, v, T, w, x, V, y, W, z, A, G, H, J, K, L, U, X, Y, Z, _, $, a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, aa, ab, ac, ad, ae, af, ag, ah, ai, aj, ak, al, am, an, ao, ap, aq, ar, as, at, au, av, aw, ax, ay, az, aA, aB, aC, aD, aE, aF, aG, aH, aI, aJ, aK, aL, aM, aN, aO, aP, aQ, aR, aS, aT, aU, aV, aW, aX, aY } from "../server.bundle.mjs";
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
import "child_process";
import "module";
import "node:tls";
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
  b as ColumnAliasProxyHandler,
  d as ColumnBuilder,
  f as Columns,
  h as ConsoleLogWriter,
  D as DefaultLogger,
  i as DrizzleError,
  j as DrizzleQueryError,
  E as ExtraConfigBuilder,
  m as ExtraConfigColumns,
  F as FakePrimitiveParam,
  I as IsAlias,
  M as Many,
  N as Name,
  n as NoopLogger,
  O as One,
  o as OriginalName,
  P as Param,
  p as Placeholder,
  Q as QueryPromise,
  R as Relation,
  q as RelationTableAliasProxyHandler,
  r as Relations,
  S as SQL,
  t as Schema,
  u as StringChunk,
  v as Subquery,
  T as Table,
  w as TableAliasProxyHandler,
  x as TransactionRollbackError,
  V as View,
  y as ViewBaseConfig,
  W as WithSubquery,
  z as aliasedRelation,
  A as aliasedTable,
  G as aliasedTableColumn,
  and,
  H as applyMixins,
  J as arrayContained,
  K as arrayContains,
  L as arrayOverlaps,
  U as asc,
  X as avg,
  Y as avgDistinct,
  Z as between,
  _ as bindIfParam,
  cosineDistance,
  $ as count,
  a0 as countDistinct,
  a1 as createMany,
  a2 as createOne,
  a3 as createTableRelationsHelpers,
  a4 as desc,
  a5 as entityKind,
  eq,
  a6 as exists,
  a7 as extractTablesRelationalConfig,
  a8 as fillPlaceholders,
  a9 as getColumnNameAndConfig,
  aa as getOperators,
  ab as getOrderByOperators,
  ac as getTableColumns,
  ad as getTableLikeName,
  ae as getTableName,
  af as getTableUniqueName,
  ag as getViewName,
  ah as getViewSelectedFields,
  ai as gt,
  aj as gte,
  hammingDistance,
  ak as hasOwnEntityKind,
  al as haveSameKeys,
  am as ilike,
  an as inArray,
  innerProduct,
  ao as is,
  ap as isConfig,
  aq as isDriverValueEncoder,
  ar as isNotNull,
  as as isNull,
  at as isSQLWrapper,
  au as isTable,
  av as isView,
  jaccardDistance,
  l1Distance,
  l2Distance,
  aw as like,
  ax as lt,
  lte,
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
