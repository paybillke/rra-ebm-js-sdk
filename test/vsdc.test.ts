import { describe, test, beforeAll, expect } from 'vitest';
import { EbmVClient } from '../src/services/EbmVClient'; // Adjust import path as needed
import { VsdcConfig } from '../src/config';

// ====================== ENV VALIDATION ======================
const requiredEnvVars = [
  'RRA_TIN',          // 9-character Rwandan TIN
  'RRA_DVC_SERL_NO'   // Device Serial Number for initialization
] as const;

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`❌ Missing required environment variable: ${envVar}`);
  }
}

// ====================== HELPERS ======================
const formatDateForVsdc = (daysOffset: number = 0): string => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().replace(/[-:T.]/g, '').slice(0, 14); // YYYYMMDDhhmmss
};

const formatDateForVsdcShort = (daysOffset: number = 0): string => {
  return formatDateForVsdc(daysOffset).slice(0, 8); // YYYYMMDD
};

const logSection = (title: string) => {
  const line = '='.repeat(70);
  console.log(`\n${line}\n${title}\n${line}`);
};

// ====================== CONFIG ======================
const config: VsdcConfig = {
  env: 'sbx', // 'sbx' or 'prod'
  url: {
    sbx: 'http://localhost:8080/vsdc',
    prod: 'https://localhost:8080/vsdc',
  },
  vsdc: {
    tin: process.env.RRA_TIN!,
    bhf_id: process.env.RRA_BHF_ID || '00',
    cmc_key: process.env.RRA_CMC_KEY || '', // Will be populated after initialization
  },
  http: { timeout: 30 },
};

// ====================== TEST SUITE ======================
describe('RRA EBM VSDC Integration Tests', () => {
  let ebmClient: EbmVClient;

  beforeAll(async () => {
    logSection('INITIALIZING SDK & DEVICE');
    ebmClient = new EbmVClient(config);

    // STEP 1: Device Initialization
    // This authenticates the device and retrieves the cmcKey required for subsequent requests
    // try {
      const initRes = await ebmClient.selectInitVsdcInfo({
        tin: config.vsdc.tin,
        bhfId: config.vsdc.bhf_id,
        dvcSrlNo: process.env.RRA_DVC_SERL_NO!
      }) as any;
      
      console.log(`✅ Initialization response: ${initRes?.resultMsg}`);
      
      // Extract cmcKey from the response and update the config
      // RRA response structure: { data: { info: { cmcKey: "..." } } }
      const cmcKey = initRes?.data?.info?.cmcKey || initRes?.cmcKey;
      if (cmcKey) {
        config.vsdc.cmc_key = cmcKey;
        console.log(`🔑 CMC Key updated: ${cmcKey.substring(0, 25)}...`);
      } else {
        console.warn('⚠️ CMC Key not found in response. Device may not be registered on RRA portal yet.');
      }
    // } catch (error: any) {
    //   console.warn(`⚠️ Initialization failed: ${error.message}`);
    // }
  }, 60_000); // Extended timeout for initialization

  // ====================== TEST CASES ======================

  test('STEP 2: Code List Search', async () => {
    logSection('STEP 2: CODE LIST SEARCH');
    const response = await ebmClient.selectCodeList({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-7)
    }) as any;
    
    const clsList = response.data?.clsList || [];
    console.log(`Found ${clsList.length} code classes`);
    expect(clsList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 3: Customer Search', async () => {
    logSection('STEP 3: CUSTOMER SEARCH');
    const response = await ebmClient.selectCustomer({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      custmTin: process.env.RRA_TIN! // Searching for self or a known test TIN
    }) as any;
    
    const custList = response.data?.custList || [];
    console.log(`Found ${custList.length} customers`);
    expect(custList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 4: Notice Search', async () => {
    logSection('STEP 4: NOTICE SEARCH');
    const response = await ebmClient.selectNoticeList({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const noticeList = response.data?.noticeList || [];
    console.log(`Found ${noticeList.length} notices`);
    expect(noticeList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 5: Item Class Search', async () => {
    logSection('STEP 5: ITEM CLASS SEARCH');
    const response = await ebmClient.selectItemClasses({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const itemClsList = response.data?.itemClsList || [];
    console.log(`Found ${itemClsList.length} item classes`);
    expect(itemClsList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 6: Save Item', async () => {
    logSection('STEP 6: SAVE ITEM');
    const response = await ebmClient.saveItem({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      itemCd: `RW2NTXU${Date.now()}`, // Unique ID to avoid conflicts
      itemClsCd: '5059690800',
      itemTyCd: '2', // 2 = Finished Product
      itemNm: `Test Item ${Date.now()}`,
      orgnNatCd: 'RW',
      pkgUnitCd: 'NT',
      qtyUnitCd: 'U',
      taxTyCd: 'B',
      dftPrc: 3500,
      isrcAplcbYn: 'N',
      useYn: 'Y',
      regrId: 'Test',
      regrNm: 'Test',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Item saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 7: Item Search', async () => {
    logSection('STEP 7: ITEM SEARCH');
    const response = await ebmClient.selectItems({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const itemList = response.data?.itemList || [];
    console.log(`Found ${itemList.length} items`);
    expect(itemList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 8: Branch Search', async () => {
    logSection('STEP 8: BRANCH SEARCH');
    const response = await ebmClient.selectBranches({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const bhfList = response.data?.bhfList || [];
    console.log(`Found ${bhfList.length} branches`);
    expect(bhfList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 9: Save Branch Customer', async () => {
    logSection('STEP 9: SAVE BRANCH CUSTOMER');
    const response = await ebmClient.saveBranchCustomer({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      custNo: `CUST${Date.now()}`,
      custTin: process.env.RRA_TIN!,
      custNm: `Test Customer ${Date.now()}`,
      useYn: 'Y',
      regrId: 'Test',
      regrNm: 'Test',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Branch customer saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 10: Save Branch User', async () => {
    logSection('STEP 10: SAVE BRANCH USER');
    const response = await ebmClient.saveBranchUser({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      userId: `user_${Date.now()}`,
      userNm: `Test User ${Date.now()}`,
      pwd: 'SecurePass123!',
      useYn: 'Y',
      regrId: 'Test',
      regrNm: 'Test',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Branch user saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 11: Save Branch Insurance', async () => {
    logSection('STEP 11: SAVE BRANCH INSURANCE');
    const response = await ebmClient.saveBranchInsurance({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      isrccCd: `INS${Date.now()}`,
      isrccNm: `Test Insurance ${Date.now()}`,
      isrcRt: 20,
      useYn: 'Y',
      regrId: 'Test',
      regrNm: 'Test',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Branch insurance saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 12: Save Item Composition', async () => {
    logSection('STEP 12: SAVE ITEM COMPOSITION');
    const response = await ebmClient.saveItemComposition({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      itemCd: `RW2NTXU${Date.now()}`, // Parent item
      cpstItemCd: `RW2NTXU${Date.now() - 1000}`, // Component item
      cpstQty: 2,
      regrId: 'Test',
      regrNm: 'Test',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Item composition saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 13: Imported Items Search', async () => {
    logSection('STEP 13: IMPORTED ITEMS SEARCH');
    const response = await ebmClient.selectImportedItems({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const itemList = response.data?.itemList || [];
    console.log(`Found ${itemList.length} imported items`);
    expect(itemList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 14: Update Import Item', async () => {
    logSection('STEP 14: UPDATE IMPORT ITEM');
    // Note: Requires valid taskCd/dclDe from your environment. Using placeholders.
    const response = await ebmClient.updateImportedItem({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      taskCd: '2231943',
      dclDe: '20191217',
      itemSeq: 1,
      hsCd: '1231531231',
      itemClsCd: '5022110801',
      itemCd: `RW2NTXU${Date.now()}`,
      imptItemSttsCd: '3', // 3 = Approved
      remark: 'Updated via Vitest',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Import item updated: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 15: Purchase Sales Search', async () => {
    logSection('STEP 15: PURCHASE SALES SEARCH');
    const response = await ebmClient.selectPurchases({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const saleList = response.data?.saleList || [];
    console.log(`Found ${saleList.length} purchase sales`);
    expect(saleList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 16: Save Purchase Transaction', async () => {
    logSection('STEP 16: SAVE PURCHASE TRANSACTION');
    const response = await ebmClient.savePurchase({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      invcNo: 1,
      orgInvcNo: 0,
      spplrTin: process.env.RRA_TIN!,
      spplrBhfId: '00',
      spplrNm: 'Test Supplier',
      spplrInvcNo: 1001,
      regTyCd: 'M',
      pchsTyCd: 'N',
      rcptTyCd: 'P',
      pmtTyCd: '01',
      pchsSttsCd: '02',
      cfmDt: formatDateForVsdc(),
      pchsDt: formatDateForVsdcShort(),
      totItemCnt: 1,
      taxblAmtA: 0, taxblAmtB: 10000, taxblAmtC: 0, taxblAmtD: 0,
      taxRtA: 0, taxRtB: 18, taxRtC: 0, taxRtD: 0,
      taxAmtA: 0, taxAmtB: 1800, taxAmtC: 0, taxAmtD: 0,
      totTaxblAmt: 10000,
      totTaxAmt: 1800,
      totAmt: 11800,
      regrId: 'Test', regrNm: 'Test', modrId: 'Test', modrNm: 'Test',
      itemList: [
        {
          itemSeq: 1,
          itemCd: `RW2NTXU${Date.now()}`,
          itemClsCd: '5059690800',
          itemNm: 'Test Purchase Item',
          pkgUnitCd: 'NT',
          pkg: 1,
          qtyUnitCd: 'U',
          qty: 1,
          prc: 10000,
          splyAmt: 10000,
          dcRt: 0,
          dcAmt: 0,
          taxblAmt: 10000,
          taxTyCd: 'B',
          taxAmt: 1800,
          totAmt: 11800,
        }
      ]
    }) as any;
    
    console.log(`✅ Purchase saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 45_000);

  test('STEP 17: Save Sales Transaction', async () => {
    logSection('STEP 17: SAVE SALES TRANSACTION');
    const response = await ebmClient.saveSalesTransaction({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      invcNo: 1,
      orgInvcNo: 0,
      custTin: process.env.RRA_TIN!,
      custNm: 'Test Customer',
      salesTyCd: 'N',
      rcptTyCd: 'S',
      pmtTyCd: '01',
      salesSttsCd: '02',
      cfmDt: formatDateForVsdc(),
      salesDt: formatDateForVsdcShort(),
      totItemCnt: 1,
      taxblAmtA: 0, taxblAmtB: 10000, taxblAmtC: 0, taxblAmtD: 0,
      taxRtA: 0, taxRtB: 18, taxRtC: 0, taxRtD: 0,
      taxAmtA: 0, taxAmtB: 1800, taxAmtC: 0, taxAmtD: 0,
      totTaxblAmt: 10000,
      totTaxAmt: 1800,
      totAmt: 11800,
      prchrAcptcYn: 'Y',
      regrId: 'Test', regrNm: 'Test', modrId: 'Test', modrNm: 'Test',
      receipt: {
        custTin: process.env.RRA_TIN!,
        custMblNo: '0780000000',
        rptNo: 1,
        prchrAcptcYn: 'Y',
        rcptPbctDt: formatDateForVsdc(),
      },
      itemList: [
        {
          itemSeq: 1,
          itemCd: `RW2NTXU${Date.now()}`,
          itemClsCd: '5059690800',
          itemNm: 'Test Sales Item',
          pkgUnitCd: 'NT',
          pkg: 1,
          qtyUnitCd: 'U',
          qty: 1,
          prc: 10000,
          splyAmt: 10000,
          dcRt: 0,
          dcAmt: 0,
          taxTyCd: 'B',
          taxblAmt: 10000,
          totTaxAmt: 1800, // Note: RRA requires 'totTaxAmt' for sales items
          totAmt: 11800,
        }
      ]
    }) as any;
    
    console.log(`✅ Sales saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 45_000);

  test('STEP 18: Stock Movement Search', async () => {
    logSection('STEP 18: STOCK MOVEMENT SEARCH');
    const response = await ebmClient.selectStockMovement({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      lastReqDt: formatDateForVsdc(-30)
    }) as any;
    
    const stockList = response.data?.stockList || [];
    console.log(`Found ${stockList.length} stock movements`);
    expect(stockList).toBeInstanceOf(Array);
  }, 30_000);

  test('STEP 19: Save Stock In/Out', async () => {
    logSection('STEP 19: SAVE STOCK IN/OUT');
    const response = await ebmClient.saveStockIO({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      sarNo: 1,
      orgSarNo: 1,
      regTyCd: 'M',
      custTin: process.env.RRA_TIN!,
      custNm: 'Test Branch',
      custBhfId: '01',
      sarTyCd: '13', // 13 = Stock Movement Out
      ocrnDt: formatDateForVsdcShort(),
      totItemCnt: 1,
      totTaxblAmt: 10000,
      totTaxAmt: 1800,
      totAmt: 11800,
      regrId: 'Test', regrNm: 'Test', modrId: 'Test', modrNm: 'Test',
      itemList: [
        {
          itemSeq: 1,
          itemCd: `RW2NTXU${Date.now()}`,
          itemClsCd: '5059690800',
          itemNm: 'Test Stock Item',
          pkgUnitCd: 'NT',
          pkg: 1,
          qtyUnitCd: 'U',
          qty: 1,
          prc: 10000,
          splyAmt: 10000,
          totDcAmt: 0,
          taxblAmt: 10000,
          taxTyCd: 'B',
          taxAmt: 1800,
          totAmt: 11800,
        }
      ]
    }) as any;
    
    console.log(`✅ Stock In/Out saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);

  test('STEP 20: Save Stock Master', async () => {
    logSection('STEP 20: SAVE STOCK MASTER');
    const response = await ebmClient.saveStockMaster({
      tin: config.vsdc.tin,
      bhfId: config.vsdc.bhf_id,
      itemCd: `RW2NTXU${Date.now()}`,
      rsdQty: 100,
      regrId: 'Test',
      regrNm: 'Test',
      modrId: 'Test',
      modrNm: 'Test',
    }) as any;
    
    console.log(`✅ Stock master saved: ${response.resultMsg}`);
    expect(response.resultCd).toBe('000');
  }, 30_000);
});