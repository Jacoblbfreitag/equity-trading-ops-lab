/**
 * A small, fictional stock universe used across the lessons. Names, prices and volumes
 * are made up but realistic in scale; nothing here is live data.
 */
export type Region = 'EU' | 'US' | 'JP';

export interface Stock {
  ticker: string;
  name: string;
  sector: string;
  region: Region;
  ccy: string;
  price: number;
  beta: number;
  /** Daily idiosyncratic volatility. */
  idioVol: number;
  /** Average daily volume, shares. */
  adv: number;
}

export const universe: Stock[] = [
  { ticker: 'NRDB', name: 'Nordbank', sector: 'Financials', region: 'EU', ccy: 'EUR', price: 11.42, beta: 1.15, idioVol: 0.012, adv: 9_500_000 },
  { ticker: 'HAVN', name: 'Havn Shipping', sector: 'Industrials', region: 'EU', ccy: 'DKK', price: 182.5, beta: 1.3, idioVol: 0.022, adv: 600_000 },
  { ticker: 'PHRX', name: 'Pharmex', sector: 'Health Care', region: 'EU', ccy: 'DKK', price: 712, beta: 0.7, idioVol: 0.014, adv: 1_800_000 },
  { ticker: 'VOLT', name: 'Voltaris Wind', sector: 'Utilities', region: 'EU', ccy: 'DKK', price: 94.2, beta: 1.25, idioVol: 0.028, adv: 2_400_000 },
  { ticker: 'KRNE', name: 'Kroner Retail', sector: 'Consumer', region: 'EU', ccy: 'SEK', price: 236.4, beta: 0.95, idioVol: 0.016, adv: 1_100_000 },
  { ticker: 'SILX', name: 'Silexa Semis', sector: 'Technology', region: 'US', ccy: 'USD', price: 148.3, beta: 1.45, idioVol: 0.021, adv: 14_000_000 },
  { ticker: 'CLDW', name: 'Cloudway', sector: 'Technology', region: 'US', ccy: 'USD', price: 62.15, beta: 1.3, idioVol: 0.024, adv: 8_200_000 },
  { ticker: 'MDTC', name: 'Meditech Corp', sector: 'Health Care', region: 'US', ccy: 'USD', price: 104.8, beta: 0.8, idioVol: 0.013, adv: 3_900_000 },
  { ticker: 'GRNB', name: 'Granite Bancorp', sector: 'Financials', region: 'US', ccy: 'USD', price: 47.6, beta: 1.1, idioVol: 0.015, adv: 5_300_000 },
  { ticker: 'PETR', name: 'Petrolux', sector: 'Energy', region: 'US', ccy: 'USD', price: 88.9, beta: 0.9, idioVol: 0.018, adv: 6_700_000 },
  { ticker: 'SAKR', name: 'Sakura Robotics', sector: 'Industrials', region: 'JP', ccy: 'JPY', price: 4_215, beta: 1.2, idioVol: 0.019, adv: 2_100_000 },
  { ticker: 'KAIH', name: 'Kaiho Trading', sector: 'Industrials', region: 'JP', ccy: 'JPY', price: 2_870, beta: 1.0, idioVol: 0.014, adv: 3_500_000 },
];

export const stockByTicker = (t: string) => universe.find((s) => s.ticker === t)!;
