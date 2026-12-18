/**
 * Supported EPC encoding schemes.
 *
 * @example
 * ```ts
 * const scheme: EpcScheme = EpcScheme.SGTIN_96;
 * scheme;
 * // => 'sgtin-96'
 * ```
 */
export enum EpcScheme {
  SGTIN_96 = 'sgtin-96',
  GID_96 = 'gid-96',
}

/**
 * Parsed EPC result union.
 *
 * @example
 * ```ts
 * const result: EpcResult = {
 *   scheme: EpcScheme.GID_96,
 *   hex: '000000000000000000000000',
 *   binary: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
 *   uri: 'urn:epc:tag:gid-96:0.0.0',
 *   fields: { managerNumber: '0', objectClass: '0', serial: '0' },
 * };
 * result.scheme;
 * // => EpcScheme.GID_96
 * ```
 */
export type EpcResult = Sgtin96Result | Gid96Result;

/**
 * Input for encoding an SGTIN-96 EPC.
 *
 * @example
 * ```ts
 * const input: Sgtin96Input = {
 *   companyPrefix: '0614141',
 *   itemReference: '812345',
 *   serial: 12345,
 *   filter: 3,
 * };
 * input.companyPrefix;
 * // => '0614141'
 * ```
 */
export type Sgtin96Input = {
  /**
   * Company prefix assigned by GS1. Its digit count selects the partition, so
   * pass it as a string to keep leading zeros. A number is accepted only with
   * `partition` set, and is left-padded to that partition's width.
   */
  companyPrefix: string | number;
  /** Item reference within the company prefix. */
  itemReference: string | number;
  /** Serial number for the individual item. */
  serial: string | number | bigint;
  /** Filter value used in tag encoding (0-7). Defaults to 0 ("all others"). */
  filter?: number;
  /** Partition value used in tag encoding. */
  partition?: number;
};

/**
 * Input for encoding a GID-96 EPC.
 *
 * @example
 * ```ts
 * const input: Gid96Input = { managerNumber: 1, objectClass: 2, serial: 3 };
 * input.serial;
 * // => 3
 * ```
 */
export type Gid96Input = {
  /** Manager number assigned by the issuer. */
  managerNumber: string | number;
  /** Object class within the manager number. */
  objectClass: string | number;
  /** Serial number for the individual item. */
  serial: string | number | bigint;
};

/** Options shared by the GTIN-to-SGTIN-96 encoders. */
type TradeItemToSgtin96Options = {
  /** Length of the company prefix portion. */
  companyPrefixLength: number;
  /** Serial number for the individual item. */
  serial: string | number | bigint;
  /** Indicator digit used to form the GTIN. */
  indicatorDigit?: number;
  /**
   * Filter value used in tag encoding (0-7). Defaults to 1 ("point of sale
   * item"), unlike `encodeSgtin96`, which defaults to 0.
   */
  filter?: number;
  /** Partition value used in tag encoding. */
  partition?: number;
};

/**
 * Input for converting a GTIN-12 into an SGTIN-96 EPC. Give the code as either
 * `gtin12` or `upc` (UPC-A is the barcode form of GTIN-12).
 *
 * @example
 * ```ts
 * const input: Gtin12ToSgtin96Input = {
 *   upc: '036000291452',
 *   companyPrefixLength: 6,
 *   serial: 123,
 *   indicatorDigit: 1,
 * };
 * input.upc;
 * // => '036000291452'
 * ```
 */
export type Gtin12ToSgtin96Input = TradeItemToSgtin96Options &
  (
    | { /** 12-digit GTIN-12. */ gtin12: string; upc?: never }
    | { /** 12-digit UPC-A (GTIN-12). */ upc: string; gtin12?: never }
  );

/** Input for converting a UPC-A into an SGTIN-96 EPC. */
export type UpcToSgtin96Input = Gtin12ToSgtin96Input;

/**
 * Input for converting a GTIN-13 into an SGTIN-96 EPC. Give the code as either
 * `gtin13` or `ean13`.
 */
export type Gtin13ToSgtin96Input = TradeItemToSgtin96Options &
  (
    | { /** 13-digit GTIN-13. */ gtin13: string; ean13?: never }
    | { /** 13-digit EAN-13 (GTIN-13). */ ean13: string; gtin13?: never }
  );

/** Input for converting an EAN-13 into an SGTIN-96 EPC. */
export type Ean13ToSgtin96Input = Gtin13ToSgtin96Input;

/**
 * Input for converting a GTIN-8 into an SGTIN-96 EPC. Give the code as either
 * `gtin8` or `ean8`.
 */
export type Gtin8ToSgtin96Input = TradeItemToSgtin96Options &
  (
    | { /** 8-digit GTIN-8. */ gtin8: string; ean8?: never }
    | { /** 8-digit EAN-8 (GTIN-8). */ ean8: string; gtin8?: never }
  );

/** Input for converting an EAN-8 into an SGTIN-96 EPC. */
export type Ean8ToSgtin96Input = Gtin8ToSgtin96Input;

/**
 * SGTIN-96 encoding result.
 *
 * @example
 * ```ts
 * const result: Sgtin96Result = {
 *   scheme: EpcScheme.SGTIN_96,
 *   hex: '000000000000000000000000',
 *   binary: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
 *   uri: 'urn:epc:tag:sgtin-96:0.0000000.000000.0',
 *   fields: {
 *     filter: 0,
 *     partition: 5,
 *     companyPrefix: '0000000',
 *     itemReference: '000000',
 *     serial: '0',
 *   },
 * };
 * result.fields.serial;
 * // => '0'
 * ```
 */
export type Sgtin96Result = {
  /** EPC scheme for the result. */
  scheme: EpcScheme.SGTIN_96;
  /** 96-bit EPC represented as hex. */
  hex: string;
  /** 96-bit EPC represented as binary. */
  binary: string;
  /** Tag URI representation of the EPC. */
  uri: string;
  /** Parsed fields decoded from the EPC. */
  fields: {
    /** Filter value encoded in the tag. */
    filter: number;
    /** Partition value encoded in the tag. */
    partition: number;
    /** Company prefix assigned by GS1. */
    companyPrefix: string;
    /** Item reference within the company prefix. */
    itemReference: string;
    /** Serial number for the individual item. */
    serial: string;
  };
};

/**
 * GID-96 encoding result.
 *
 * @example
 * ```ts
 * const result: Gid96Result = {
 *   scheme: EpcScheme.GID_96,
 *   hex: '000000000000000000000000',
 *   binary: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
 *   uri: 'urn:epc:tag:gid-96:0.0.0',
 *   fields: { managerNumber: '0', objectClass: '0', serial: '0' },
 * };
 * result.uri;
 * // => 'urn:epc:tag:gid-96:0.0.0'
 * ```
 */
export type Gid96Result = {
  /** EPC scheme for the result. */
  scheme: EpcScheme.GID_96;
  /** 96-bit EPC represented as hex. */
  hex: string;
  /** 96-bit EPC represented as binary. */
  binary: string;
  /** Tag URI representation of the EPC. */
  uri: string;
  /** Parsed fields decoded from the EPC. */
  fields: {
    /** Manager number assigned by the issuer. */
    managerNumber: string;
    /** Object class within the manager number. */
    objectClass: string;
    /** Serial number for the individual item. */
    serial: string;
  };
};
