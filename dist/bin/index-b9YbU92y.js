import { s as sql, i as is, C as Column, e as eq, l as lte, a as and } from "../server.bundle.mjs";
import { B, b, c, d, f, D, g, h, E, j, F, I, M, N, k, O, m, P, n, Q, R, o, p, S, q, r, t, T, u, v, V, w, W, x, y, z, A, G, H, J, K, L, U, X, Y, Z, _, $, a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, aa, ab, ac, ad, ae, af, ag, ah, ai, aj, ak, al, am, an, ao, ap, aq, ar, as, at, au, av, aw, ax, ay, az, aA, aB, aC, aD, aE, aF, aG, aH, aI, aJ, aK, aL, aM, aN } from "../server.bundle.mjs";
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
import "node:os";
import "better-auth";
import "better-auth/adapters/drizzle";
import "http";
import "https";
import "assert";
import "http2";
import "child_process";
import "module";
import "node:tls";
import "node:dns/promises";
function count(expression) {
  return sql`count(${expression || sql.raw("*")})`.mapWith(Number);
}
function countDistinct(expression) {
  return sql`count(distinct ${expression})`.mapWith(Number);
}
function avg(expression) {
  return sql`avg(${expression})`.mapWith(String);
}
function avgDistinct(expression) {
  return sql`avg(distinct ${expression})`.mapWith(String);
}
function sum(expression) {
  return sql`sum(${expression})`.mapWith(String);
}
function sumDistinct(expression) {
  return sql`sum(distinct ${expression})`.mapWith(String);
}
function max(expression) {
  return sql`max(${expression})`.mapWith(is(expression, Column) ? expression : String);
}
function min(expression) {
  return sql`min(${expression})`.mapWith(is(expression, Column) ? expression : String);
}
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
  Column,
  b as ColumnAliasProxyHandler,
  c as ColumnBuilder,
  d as Columns,
  f as ConsoleLogWriter,
  D as DefaultLogger,
  g as DrizzleError,
  h as DrizzleQueryError,
  E as ExtraConfigBuilder,
  j as ExtraConfigColumns,
  F as FakePrimitiveParam,
  I as IsAlias,
  M as Many,
  N as Name,
  k as NoopLogger,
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
  and,
  A as applyMixins,
  G as arrayContained,
  H as arrayContains,
  J as arrayOverlaps,
  K as asc,
  avg,
  avgDistinct,
  L as between,
  U as bindIfParam,
  cosineDistance,
  count,
  countDistinct,
  X as createMany,
  Y as createOne,
  Z as createTableRelationsHelpers,
  _ as desc,
  $ as entityKind,
  eq,
  a0 as exists,
  a1 as extractTablesRelationalConfig,
  a2 as fillPlaceholders,
  a3 as getColumnNameAndConfig,
  a4 as getOperators,
  a5 as getOrderByOperators,
  a6 as getTableColumns,
  a7 as getTableLikeName,
  a8 as getTableName,
  a9 as getTableUniqueName,
  aa as getViewName,
  ab as getViewSelectedFields,
  ac as gt,
  ad as gte,
  hammingDistance,
  ae as hasOwnEntityKind,
  af as haveSameKeys,
  ag as ilike,
  ah as inArray,
  innerProduct,
  is,
  ai as isConfig,
  aj as isDriverValueEncoder,
  ak as isNotNull,
  al as isNull,
  am as isSQLWrapper,
  an as isTable,
  ao as isView,
  jaccardDistance,
  l1Distance,
  l2Distance,
  ap as like,
  aq as lt,
  lte,
  ar as mapColumnsInAliasedSQLToAlias,
  as as mapColumnsInSQLToAlias,
  at as mapRelationalRow,
  au as mapResultRow,
  av as mapUpdateSet,
  max,
  min,
  aw as name,
  ax as ne,
  ay as noopDecoder,
  az as noopEncoder,
  aA as noopMapper,
  aB as normalizeRelation,
  aC as not,
  aD as notBetween,
  aE as notExists,
  aF as notIlike,
  aG as notInArray,
  aH as notLike,
  aI as or,
  aJ as orderSelectedFields,
  aK as param,
  aL as placeholder,
  aM as relations,
  sql,
  sum,
  sumDistinct,
  aN as textDecoder
};
