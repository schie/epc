import {
  appendGs1CheckDigit,
  computeGs1CheckDigit,
  encodeSgtin96,
  encodeSgtin96FromEan13,
  encodeSgtin96FromEan8,
  encodeSgtin96FromGtin12,
  encodeSgtin96FromGtin13,
  encodeSgtin96FromGtin8,
  encodeSgtin96FromUpcA,
  isSgtin96Header,
  parseSgtin96,
  resolveSgtinPartition,
  sgtin96ToGtin14,
  validateGs1CheckDigit,
} from '../../src/sgtin-96.js';
import { buildEpc96 } from '../../src/_utils.js';
import type { Sgtin96Result } from '../../src/types.js';

const SAMPLE_COMPANY_PREFIX = '0614141';
const SAMPLE_ITEM_REFERENCE = '812345';

const baseInput = {
  companyPrefix: SAMPLE_COMPANY_PREFIX,
  itemReference: SAMPLE_ITEM_REFERENCE,
  serial: 12345,
  filter: 3,
} as const;

describe('encodeSgtin96 and parseSgtin96', () => {
  it('round-trips SGTIN-96 fields', () => {
    const encoded = encodeSgtin96(baseInput);
    const parsed = parseSgtin96(BigInt(`0x${encoded.hex}`));

    expect(encoded.scheme).toBe(parsed.scheme);
    expect(encoded.fields).toEqual(parsed.fields);
    expect(encoded.uri).toBe(
      `urn:epc:tag:sgtin-96:${baseInput.filter}.${SAMPLE_COMPANY_PREFIX}.${SAMPLE_ITEM_REFERENCE}.${baseInput.serial}`,
    );
    expect(encoded.binary).toHaveLength(96);
  });

  it('defaults filter to zero when omitted', () => {
    const encoded = encodeSgtin96({
      companyPrefix: SAMPLE_COMPANY_PREFIX,
      itemReference: SAMPLE_ITEM_REFERENCE,
      serial: 1,
    });

    expect(encoded.fields.filter).toBe(0);
  });

  it('rejects invalid filter values', () => {
    expect(() =>
      encodeSgtin96({
        companyPrefix: SAMPLE_COMPANY_PREFIX,
        itemReference: SAMPLE_ITEM_REFERENCE,
        serial: 1,
        filter: 9,
      }),
    ).toThrow('Filter must be an integer between 0 and 7');
  });

  it('rejects serials that exceed 38 bits', () => {
    expect(() =>
      encodeSgtin96({
        companyPrefix: SAMPLE_COMPANY_PREFIX,
        itemReference: SAMPLE_ITEM_REFERENCE,
        serial: 274_877_906_944n,
      }),
    ).toThrow('serial must fit within 38 bits');
  });

  it('rejects a numeric company prefix without a partition', () => {
    expect(() =>
      encodeSgtin96({ companyPrefix: 614141, itemReference: 812345, serial: 1 }),
    ).toThrow('companyPrefix as a number loses leading zeros');
  });

  it('pads a numeric company prefix to the given partition', () => {
    const fromNumber = encodeSgtin96({ ...baseInput, companyPrefix: 614141, partition: 5 });

    expect(fromNumber).toEqual(encodeSgtin96(baseInput));
  });

  it('rejects a numeric company prefix that is too long for its partition', () => {
    expect(() => encodeSgtin96({ ...baseInput, companyPrefix: 12345678, partition: 5 })).toThrow(
      'companyPrefix must be at most 7 digits',
    );
  });

  it('rejects a numeric company prefix with an unsupported partition', () => {
    expect(() => encodeSgtin96({ ...baseInput, companyPrefix: 614141, partition: 7 })).toThrow(
      'Unsupported SGTIN-96 partition 7',
    );
  });

  it('rejects unsupported partitions when parsing', () => {
    const value = buildEpc96([
      { value: 0x30n, bits: 8 },
      { value: 0n, bits: 3 },
      { value: 7n, bits: 3 },
      { value: 0n, bits: 40 },
      { value: 0n, bits: 4 },
      { value: 0n, bits: 38 },
    ]);

    expect(() => parseSgtin96(value)).toThrow('Unsupported SGTIN-96 partition 7');
  });

  it('rejects a company prefix that exceeds its partition digit width', () => {
    const value = buildEpc96([
      { value: 0x30n, bits: 8 },
      { value: 0n, bits: 3 },
      { value: 0n, bits: 3 },
      { value: (1n << 40n) - 1n, bits: 40 },
      { value: 0n, bits: 4 },
      { value: 0n, bits: 38 },
    ]);

    expect(() => parseSgtin96(value)).toThrow('companyPrefix must fit within 12 digits');
  });

  it('rejects an item reference that exceeds its partition digit width', () => {
    const value = buildEpc96([
      { value: 0x30n, bits: 8 },
      { value: 0n, bits: 3 },
      { value: 0n, bits: 3 },
      { value: 0n, bits: 40 },
      { value: (1n << 4n) - 1n, bits: 4 },
      { value: 0n, bits: 38 },
    ]);

    expect(() => parseSgtin96(value)).toThrow('itemReference must fit within 1 digit');
  });
});

describe('GS1 check digit helpers', () => {
  it.each([
    { payload: '03600029145', checkDigit: 2 },
    { payload: '72527273070', checkDigit: 6 },
  ])('computes, appends, and validates check digits for $payload', ({ payload, checkDigit }) => {
    expect(computeGs1CheckDigit(payload)).toBe(checkDigit);
    expect(appendGs1CheckDigit(payload)).toBe(`${payload}${checkDigit}`);
    expect(validateGs1CheckDigit(`${payload}${checkDigit}`)).toBe(true);
  });

  it('rejects empty payloads', () => {
    expect(() => computeGs1CheckDigit('')).toThrow('payload must contain at least one digit');
  });

  it('rejects too-short codes', () => {
    expect(() => validateGs1CheckDigit('1')).toThrow('code must contain at least two digits');
  });

  it('returns false for mismatched check digits', () => {
    expect(validateGs1CheckDigit('036000291453')).toBe(false);
  });
});

describe('encodeSgtin96FromUpcA', () => {
  it('is an alias for the GTIN-12 encoder', () => {
    expect(encodeSgtin96FromUpcA).toBe(encodeSgtin96FromGtin12);
    expect(
      encodeSgtin96FromGtin12({
        gtin12: '036000291452',
        companyPrefixLength: 6,
        serial: 123,
      }),
    ).toEqual(
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial: 123,
      }),
    );
  });

  it('encodes a valid UPC-A into SGTIN-96', () => {
    const encoded = encodeSgtin96FromUpcA({
      upc: '036000291452',
      companyPrefixLength: 6,
      serial: 123,
      indicatorDigit: 1,
    });

    expect(encoded.fields.filter).toBe(1);
    expect(encoded.fields.companyPrefix).toBe('0036000');
    expect(encoded.fields.itemReference).toBe('129145');
  });

  it('defaults the indicator digit to zero', () => {
    const encoded = encodeSgtin96FromUpcA({
      upc: '036000291452',
      companyPrefixLength: 6,
      serial: 123,
    });

    expect(encoded.fields.itemReference).toBe('029145');
  });

  it('accepts a numeric string serial that does not start with 0', () => {
    const encoded = encodeSgtin96FromUpcA({
      upc: '036000291452',
      companyPrefixLength: 6,
      serial: '123',
    });

    expect(encoded.fields.serial).toBe('123');
  });

  it('rejects invalid company prefix lengths', () => {
    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 0,
        serial: 1,
      }),
    ).toThrow('companyPrefixLength must be a positive integer');

    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 12,
        serial: 1,
      }),
    ).toThrow('companyPrefixLength must leave room for an item reference');
  });

  it('rejects a missing code at runtime', () => {
    expect(() =>
      encodeSgtin96FromUpcA({ companyPrefixLength: 6, serial: 1 } as unknown as Parameters<
        typeof encodeSgtin96FromUpcA
      >[0]),
    ).toThrow('gtin12 must be a 12-digit string');
  });

  it('rejects UPCs with invalid check digits', () => {
    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291453',
        companyPrefixLength: 6,
        serial: 1,
      }),
    ).toThrow('UPC check digit mismatch: expected 2, got 3');
  });

  it('rejects invalid indicator digits', () => {
    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial: 1,
        indicatorDigit: 10,
      }),
    ).toThrow('indicatorDigit must be an integer between 0 and 9');
  });

  it.each<string | number | bigint>([0, '0', 0n])(
    'accepts serial %p, matching encodeSgtin96',
    (serial) => {
      const encoded = encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial,
      });

      expect(encoded.fields.serial).toBe('0');
      expect(encoded).toEqual(
        encodeSgtin96({ companyPrefix: '0036000', itemReference: '029145', serial: 0, filter: 1 }),
      );
    },
  );

  it('rejects invalid serial values', () => {
    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial: -1,
      }),
    ).toThrow('serial must be a non-negative integer');

    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial: 274_877_906_944,
      }),
    ).toThrow('serial must be less than or equal to 274877906943');

    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial: '1234567890123',
      }),
    ).toThrow('serial must be 1 to 12 digits');

    expect(() =>
      encodeSgtin96FromUpcA({
        upc: '036000291452',
        companyPrefixLength: 6,
        serial: '0001',
      }),
    ).toThrow('serial must not start with 0');
  });
});

describe('GTIN-13/EAN-13 and GTIN-8/EAN-8 encoders', () => {
  it.each([
    {
      encode: () =>
        encodeSgtin96FromGtin12({
          gtin12: '036000291452',
          companyPrefixLength: 11,
          serial: 123,
        }),
      companyPrefix: '003600029145',
    },
    {
      encode: () =>
        encodeSgtin96FromGtin13({
          gtin13: '4006381333931',
          companyPrefixLength: 12,
          serial: 123,
        }),
      companyPrefix: '400638133393',
    },
    {
      encode: () =>
        encodeSgtin96FromGtin8({
          gtin8: '96385074',
          companyPrefixLength: 7,
          serial: 123,
        }),
      companyPrefix: '000009638507',
    },
  ])('supports a partition-0 company prefix', ({ encode, companyPrefix }) => {
    const encoded = encode();

    expect(encoded.fields.partition).toBe(0);
    expect(encoded.fields.companyPrefix).toBe(companyPrefix);
    expect(encoded.fields.itemReference).toBe('0');
  });

  it('encodes GTIN-13 and exposes EAN-13 as an alias', () => {
    expect(encodeSgtin96FromEan13).toBe(encodeSgtin96FromGtin13);
    const encoded = encodeSgtin96FromGtin13({
      gtin13: '4006381333931',
      companyPrefixLength: 7,
      serial: 123,
    });

    expect(encoded.fields.companyPrefix).toBe('4006381');
    expect(encoded.fields.itemReference).toBe('033393');
    expect(sgtin96ToGtin14(encoded)).toBe('04006381333931');

    expect(
      encodeSgtin96FromEan13({
        ean13: '4006381333931',
        companyPrefixLength: 7,
        serial: 123,
      }),
    ).toEqual(encoded);
  });

  it('encodes GTIN-8 and exposes EAN-8 as an alias', () => {
    expect(encodeSgtin96FromEan8).toBe(encodeSgtin96FromGtin8);
    const encoded = encodeSgtin96FromEan8({
      ean8: '96385074',
      companyPrefixLength: 3,
      serial: 123,
    });

    expect(encoded.fields.companyPrefix).toBe('00000963');
    expect(encoded.fields.itemReference).toBe('08507');
    expect(sgtin96ToGtin14(encoded.hex)).toBe('00000096385074');

    expect(
      encodeSgtin96FromGtin8({
        gtin8: '96385074',
        companyPrefixLength: 3,
        serial: 123,
      }),
    ).toEqual(encoded);
  });
});

describe('sgtin96ToGtin14', () => {
  it('converts an SGTIN-96 bigint and preserves the indicator digit', () => {
    const encoded = encodeSgtin96FromGtin12({
      gtin12: '036000291452',
      companyPrefixLength: 6,
      serial: 123,
      indicatorDigit: 1,
    });

    expect(sgtin96ToGtin14(BigInt(`0x${encoded.hex}`))).toBe('10036000291459');
  });

  it('rejects non-SGTIN EPCs', () => {
    expect(() => sgtin96ToGtin14('350000000000000000000000')).toThrow('EPC is not SGTIN-96');
  });

  it('rejects bigints outside the unsigned 96-bit range', () => {
    expect(() => sgtin96ToGtin14(-1n)).toThrow('EPC bigint must be an unsigned 96-bit value');
    expect(() => sgtin96ToGtin14(1n << 96n)).toThrow('EPC bigint must be an unsigned 96-bit value');
  });

  it('rejects invalid result objects at runtime', () => {
    expect(() => sgtin96ToGtin14(null as unknown as Sgtin96Result)).toThrow(
      'EPC must be a hex string, bigint, or SGTIN-96 result',
    );
    expect(() => sgtin96ToGtin14({} as Sgtin96Result)).toThrow(
      'EPC must be a hex string, bigint, or SGTIN-96 result',
    );
  });
});

describe('resolveSgtinPartition', () => {
  it('resolves partitions and validates explicit choices', () => {
    expect(resolveSgtinPartition(7)).toBe(5);
    expect(resolveSgtinPartition(7, 5)).toBe(5);
  });

  it('rejects unsupported partitions and mismatches', () => {
    expect(() => resolveSgtinPartition(7, 6)).toThrow(
      'Partition 6 expects company prefix length 6, got 7',
    );
    expect(() => resolveSgtinPartition(7, 7)).toThrow('Unsupported SGTIN-96 partition 7');
    expect(() => resolveSgtinPartition(5)).toThrow(
      'Unsupported company prefix length 5 for SGTIN-96',
    );
  });
});

describe('isSgtin96Header', () => {
  it('identifies the SGTIN-96 header', () => {
    expect(isSgtin96Header(0x30n)).toBe(true);
    expect(isSgtin96Header(0x31n)).toBe(false);
  });
});
