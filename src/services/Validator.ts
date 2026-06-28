import Joi from 'joi';
import { ValidationException } from '../exceptions/ValidationException';

type SchemaMap = Record<string, Joi.ObjectSchema<any>>;

export class Validator {
  private schemas: SchemaMap;

  constructor() {
    // CORE FIELD VALIDATORS (RRA uses 9-char TINs and 2-char Branch IDs)
    const tin = Joi.string().length(9).required().label('TIN');
    const bhfId = Joi.string().length(2).required().label('Branch ID');
    const lastReqDt = Joi.string()
      .pattern(/^\d{14}$/)
      .required()
      .label('Last Request Date (YYYYMMDDHHmmss)');
    const useYn = Joi.string().valid('Y', 'N').required().label('Use 여부 (Y/N)');

    // SCHEMAS
    this.schemas = {
      /* -----------------------------
       * INITIALIZATION
       * ----------------------------- */
      initialization: Joi.object({
        tin,
        bhfId,
        dvcSrlNo: Joi.string().min(1).max(100).required().label('Device Serial Number'),
      }),

      /* -----------------------------
       * COMMON
       * ----------------------------- */
      lastReqOnly: Joi.object({
        tin,
        bhfId,
        lastReqDt,
      }),

      selectCustomer: Joi.object({
        tin,
        bhfId,
        custmTin: Joi.string().length(9).required().label('Customer TIN'),
      }),

      /* -----------------------------
       * CUSTOMER / BRANCH
       * ----------------------------- */
      saveBhfCustomer: Joi.object({
        tin,
        bhfId,
        custNo: Joi.string().max(9).required(),
        custTin: Joi.string().length(9).required(),
        custNm: Joi.string().max(60).required(),
        adrs: Joi.string().max(300).optional().allow(null),
        telNo: Joi.string().max(20).optional().allow(null),
        email: Joi.string().max(50).optional().allow(null),
        faxNo: Joi.string().max(20).optional().allow(null),
        useYn,
        remark: Joi.string().max(1000).optional().allow(null),
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      saveBhfUser: Joi.object({
        tin,
        bhfId,
        userId: Joi.string().max(20).required(),
        userNm: Joi.string().max(60).required(),
        pwd: Joi.string().max(255).required(),
        adrs: Joi.string().max(200).optional().allow(null),
        cntc: Joi.string().max(20).optional().allow(null),
        authCd: Joi.string().max(100).optional().allow(null),
        remark: Joi.string().max(2000).optional().allow(null),
        useYn,
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      saveBhfInsurance: Joi.object({
        tin,
        bhfId,
        isrccCd: Joi.string().max(10).required(),
        isrccNm: Joi.string().max(100).required(),
        isrcRt: Joi.number().min(0).required(),
        useYn,
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      /* -----------------------------
       * ITEM
       * ----------------------------- */
      saveItem: Joi.object({
        tin,
        bhfId,
        itemCd: Joi.string().max(20).required(),
        itemClsCd: Joi.string().max(10).required(),
        itemTyCd: Joi.string().max(5).required(),
        itemNm: Joi.string().max(200).required(),
        itemStdNm: Joi.string().max(200).allow(null).optional(),
        orgnNatCd: Joi.string().max(5).required(),
        pkgUnitCd: Joi.string().max(5).required(),
        qtyUnitCd: Joi.string().max(5).required(),
        taxTyCd: Joi.string().max(5).required(),
        dftPrc: Joi.number().required(),
        grpPrcL1: Joi.number().optional().allow(null),
        grpPrcL2: Joi.number().optional().allow(null),
        grpPrcL3: Joi.number().optional().allow(null),
        grpPrcL4: Joi.number().optional().allow(null),
        grpPrcL5: Joi.number().optional().allow(null),
        btchNo: Joi.string().max(10).allow(null).optional(),
        bcd: Joi.string().max(20).allow(null).optional(),
        addInfo: Joi.string().max(7).allow(null).optional(),
        sftyQty: Joi.number().optional().allow(null),
        isrcAplcbYn: Joi.string().valid('Y', 'N').required(),
        useYn,
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      saveItemComposition: Joi.object({
        tin,
        bhfId,
        itemCd: Joi.string().max(20).required(),
        cpstItemCd: Joi.string().max(20).required(),
        cpstQty: Joi.number().min(0.001).required(),
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      updateImportItem: Joi.object({
        tin,
        bhfId,
        taskCd: Joi.string().max(50).required(),
        dclDe: Joi.string().length(8).required(),
        itemSeq: Joi.number().min(1).required(),
        hsCd: Joi.string().max(17).required(),
        itemClsCd: Joi.string().max(10).required(),
        itemCd: Joi.string().max(20).required(),
        imptItemSttsCd: Joi.string().max(5).required(),
        remark: Joi.string().max(400).optional().allow(null),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      saveTrnsSalesVsdc: Joi.object({
        // -------------------- Header --------------------
        tin,
        bhfId,
        invcNo: Joi.number().integer().min(0).required().label('Invoice Number'),
        orgInvcNo: Joi.number().integer().min(0).required().label('Original Invoice Number'),
        custTin: Joi.string().length(9).optional().allow(null).label('Customer TIN'),
        custNm: Joi.string().max(60).optional().allow(null).label('Customer Name'),
        salesTyCd: Joi.string().max(5).required().label('Sales Type Code'),
        rcptTyCd: Joi.string().max(5).required().label('Receipt Type Code'),
        pmtTyCd: Joi.string().max(5).optional().allow(null).label('Payment Type Code'),
        salesSttsCd: Joi.string().max(5).required().label('Sales Status Code'),
        cfmDt: Joi.string().pattern(/^\d{14}$/).required().label('Confirmed Date'),
        salesDt: Joi.string().pattern(/^\d{8}$/).required().label('Sales Date'),
        stockRlsDt: Joi.string().pattern(/^\d{14}$/).optional().allow(null),
        cnclReqDt: Joi.string().pattern(/^\d{14}$/).optional().allow(null),
        cnclDt: Joi.string().pattern(/^\d{14}$/).optional().allow(null),
        rfdDt: Joi.string().pattern(/^\d{14}$/).optional().allow(null),
        rfdRsnCd: Joi.string().max(5).optional().allow(null),

        // -------------------- Totals (RRA supports A, B, C, D tiers only) --------------------
        totItemCnt: Joi.number().integer().min(1).required(),
        taxblAmtA: Joi.number().required(),
        taxblAmtB: Joi.number().required(),
        taxblAmtC: Joi.number().required(),
        taxblAmtD: Joi.number().required(),
        taxRtA: Joi.number().required(),
        taxRtB: Joi.number().required(),
        taxRtC: Joi.number().required(),
        taxRtD: Joi.number().required(),
        taxAmtA: Joi.number().required(),
        taxAmtB: Joi.number().required(),
        taxAmtC: Joi.number().required(),
        taxAmtD: Joi.number().required(),
        totTaxblAmt: Joi.number().required(),
        totTaxAmt: Joi.number().required(),
        totAmt: Joi.number().required(),
        prchrAcptcYn: Joi.string().valid('Y', 'N').required(),
        remark: Joi.string().max(400).optional().allow(null),

        // -------------------- Audit --------------------
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),

        // -------------------- Receipt --------------------
        receipt: Joi.object({
          custTin: Joi.string().length(9).optional().allow(null),
          custMblNo: Joi.string().max(20).optional().allow(null),
          rptNo: Joi.number().integer().required(),
          trdeNm: Joi.string().max(20).optional().allow(null),
          adrs: Joi.string().max(200).optional().allow(null),
          topMsg: Joi.string().max(20).optional().allow(null),
          btmMsg: Joi.string().max(20).optional().allow(null),
          prchrAcptcYn: Joi.string().valid('Y', 'N').required(),
        }).required(),

        // -------------------- Items --------------------
        itemList: Joi.array().items(
          Joi.object({
            itemSeq: Joi.number().integer().min(1).required(),
            itemCd: Joi.string().max(20).required(),
            itemClsCd: Joi.string().max(10).optional().allow(null),
            itemNm: Joi.string().max(200).required(),
            bcd: Joi.string().max(20).optional().allow(null),
            pkgUnitCd: Joi.string().max(5).required(),
            pkg: Joi.number().required(),
            qtyUnitCd: Joi.string().max(5).required(),
            qty: Joi.number().required(),
            prc: Joi.number().required(),
            splyAmt: Joi.number().required(),
            dcRt: Joi.number().required(),
            dcAmt: Joi.number().required(),
            isrccCd: Joi.string().max(10).optional().allow(null),
            isrccNm: Joi.string().max(100).optional().allow(null),
            isrcRt: Joi.number().optional().allow(null),
            isrcAmt: Joi.number().optional().allow(null),
            taxTyCd: Joi.string().max(5).required(),
            taxblAmt: Joi.number().required(),
            totTaxAmt: Joi.number().required(), // Corrected from taxAmt
            totAmt: Joi.number().required(),
          }).unknown(false)
        ).min(1).required(),
      }).unknown(false),

      saveStockMaster: Joi.object({
        tin,
        bhfId,
        itemCd: Joi.string().max(20).required(),
        rsdQty: Joi.number().min(0).required(),
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),
      }),

      insertTrnsPurchase: Joi.object({
        // -------------------- Header --------------------
        tin,
        bhfId,
        spplrTin: Joi.string().length(9).optional().allow(null),
        invcNo: Joi.number().integer().min(0).required(),
        orgInvcNo: Joi.number().integer().min(0).required(),
        spplrBhfId: Joi.string().length(2).optional().allow(null),
        spplrNm: Joi.string().max(60).optional().allow(null),
        spplrInvcNo: Joi.number().integer().min(0).optional().allow(null),
        spplrSdcId: Joi.string().max(12).optional().allow(null),
        regTyCd: Joi.string().max(5).required(),
        pchsTyCd: Joi.string().max(5).required(),
        rcptTyCd: Joi.string().max(5).required(),
        pmtTyCd: Joi.string().max(5).required(),
        pchsSttsCd: Joi.string().max(5).required(),

        // Date fields
        cfmDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),
        pchsDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),
        wrhsDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),
        cnclReqDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),
        cnclDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),
        rfdDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),

        // -------------------- Totals --------------------
        totItemCnt: Joi.number().integer().min(0).required(),
        taxblAmtA: Joi.number().required(),
        taxblAmtB: Joi.number().required(),
        taxblAmtC: Joi.number().required(),
        taxblAmtD: Joi.number().required(),
        taxRtA: Joi.number().required(),
        taxRtB: Joi.number().required(),
        taxRtC: Joi.number().required(),
        taxRtD: Joi.number().required(),
        taxAmtA: Joi.number().required(),
        taxAmtB: Joi.number().required(),
        taxAmtC: Joi.number().required(),
        taxAmtD: Joi.number().required(),
        totTaxblAmt: Joi.number().required(),
        totTaxAmt: Joi.number().required(),
        totAmt: Joi.number().required(),
        remark: Joi.string().max(400).optional().allow(null),

        // -------------------- Audit --------------------
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),

        // -------------------- Items --------------------
        itemList: Joi.array().items(
          Joi.object({
            itemSeq: Joi.number().integer().min(1).required(),
            itemCd: Joi.string().max(20).required(),
            itemClsCd: Joi.string().max(10).required(),
            itemNm: Joi.string().max(200).required(),
            bcd: Joi.string().max(20).optional().allow(null),
            spplrItemClsCd: Joi.string().max(10).optional().allow(null),
            spplrItemCd: Joi.string().max(20).optional().allow(null),
            spplrItemNm: Joi.string().max(200).optional().allow(null),
            pkgUnitCd: Joi.string().max(5).required(),
            pkg: Joi.number().required(),
            qtyUnitCd: Joi.string().max(5).required(),
            qty: Joi.number().required(),
            prc: Joi.number().required(),
            splyAmt: Joi.number().required(),
            dcRt: Joi.number().required(),
            dcAmt: Joi.number().required(),
            taxblAmt: Joi.number().required(),
            taxTyCd: Joi.string().max(5).required(),
            taxAmt: Joi.number().required(),
            totAmt: Joi.number().required(),
            itemExprDt: Joi.alternatives().try(Joi.string().length(8), Joi.string().length(14)).optional().allow(null),
          }).unknown(false)
        ).required().min(1),
      }).unknown(false),
      
      insertStockIO: Joi.object({
        // -------------------- Header --------------------
        tin,
        bhfId,
        sarNo: Joi.number().integer().min(0).required(),
        orgSarNo: Joi.number().integer().min(0).required(),
        regTyCd: Joi.string().max(5).required(),
        custTin: Joi.string().length(9).optional().allow(null),
        custNm: Joi.string().max(100).optional().allow(null),
        custBhfId: Joi.string().length(2).optional().allow(null),
        sarTyCd: Joi.string().max(5).required(),
        ocrnDt: Joi.string().length(8).required(),
        totItemCnt: Joi.number().integer().min(0).required(),
        totTaxblAmt: Joi.number().required(),
        totTaxAmt: Joi.number().required(),
        totAmt: Joi.number().required(),
        remark: Joi.string().max(400).optional().allow(null),

        // -------------------- Audit --------------------
        regrId: Joi.string().max(20).required(),
        regrNm: Joi.string().max(60).required(),
        modrId: Joi.string().max(20).required(),
        modrNm: Joi.string().max(60).required(),

        // -------------------- Items --------------------
        itemList: Joi.array().items(
          Joi.object({
            itemSeq: Joi.number().integer().min(1).required(),
            itemCd: Joi.string().max(20).required(),
            itemClsCd: Joi.string().max(10).required(),
            itemNm: Joi.string().max(200).required(),
            bcd: Joi.string().max(20).optional().allow(null),
            pkgUnitCd: Joi.string().max(5).required(),
            pkg: Joi.number().required(),
            qtyUnitCd: Joi.string().max(5).required(),
            qty: Joi.number().required(),
            itemExprDt: Joi.string().length(8).optional().allow(null),
            prc: Joi.number().required(),
            splyAmt: Joi.number().required(),
            totDcAmt: Joi.number().required(),
            taxblAmt: Joi.number().required(),
            taxTyCd: Joi.string().max(5).required(),
            taxAmt: Joi.number().required(),
            totAmt: Joi.number().required(),
          }).unknown(false)
        ).required().min(1),
      }).unknown(false),
    };
  }

  validate<T extends Record<string, unknown>>(data: T, schemaName: string): T {
    const schema = this.schemas[schemaName];
    if (!schema) throw new Error(`Validation schema '${schemaName}' not defined`);

    const { error, value } = schema.validate(data, {
      abortEarly: false, // gather all errors
      allowUnknown: false, // reject unknown fields
      convert: true,
    });

    if (error) {
      // Map each error to include full field path
      const messages = error.details.map(d => {
        const path = d.path
          .map(p => (typeof p === 'number' ? `[${p}]` : p))
          .join('.');
        const key = path || '(unknown field)';
        return `${key}: ${d.message.replace(/["']/g, '')}`;
      });

      throw new ValidationException('Validation failed', messages);
    }

    return value as T;
  }
}