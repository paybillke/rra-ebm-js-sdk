export interface VsdcConfig {
  env: 'sbx' | 'prod'; // Enforce valid environments
  url: {
    sbx: string;
    prod: string;
  };  
  vsdc: {
    tin: string;
    bhf_id: string;
    cmc_key?: string;
  };
  http?: {
    timeout?: number; // seconds
  };
}

export interface OsdcConfig {
  env: 'sbx' | 'prod'; // Enforce valid environments
  url?: {
    sbx?: 'https://sdcsandbox.rra.gov.rw';
    prod?: 'https://api-ebm.rra.gov.rw';
  };  
  osdc: {
    tin: string;
    bhf_id: string;
    cmc_key?: string;
  };
  http?: {
    timeout?: number; // seconds
  };
}