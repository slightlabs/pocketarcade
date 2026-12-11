import { LEVELS } from '../shared/iq/rules';

/**
 * Yards and their fewest moves, easiest first. Found by searching every reachable position of
 * thousands of random yards for the ones furthest from a way out; logic.test.ts checks each par.
 */
export const YARDS: [par: number, yard: string][] = [
  [4, 'IE....IE.G..AAHG.DCBH..DCB.F.....F..'],
  [4, '..DD.....E..AACE..FGCBB.FGC...F.....'],
  [5, '.....DC....DC.AA.DC.EBBB.FE.GG.F....'],
  [5, 'DGGGCCD..KJJDAAK.I..HF.IBBHF.IEEHF..'],
  [5, 'BH..LLBHFF.IAAJ..I..JEEECCKDD...KGG.'],
  [5, 'JEFBBBJEF.HHJMFAAG.M.K.G.IIK.DLLLCCD'],
  [6, '.B.EE..B.HGCDAAHGCD.FFF.............'],
  [6, 'I.KKDDIHHHJ.IAA.JG.CCBBG...FF.EEE...'],
  [7, 'FFGG..JJJ..HI.AADHICCEDHB..ED.B..EKK'],
  [7, 'LG....LGDDBBJAA..IJFF..IKKHHMM..EECC'],
  [8, '.....F...EEF..AA.F....CC...GDD...GBB'],
  [8, 'HDG...HDGFFFHAAI..K..I.JKBLL.J.BEECC'],
  [9, 'HIIBB.HGGGMMAALJ..ECLJFFECDDD..C..KK'],
  [9, '..DDDL..BFFLAAB..IECCHHIEG..K.EGJJK.'],
  [10, 'DDKKKJ..EE.JAAB..FHIB..FHIG...HIG.CC'],
  [10, '...EHHBBBE..AAIE.G..I..GF.I..CFJJDDC'],
  [11, '.DHHEEGD.LFFGAALIKG...IKCCJ.IM..JBBM'],
  [11, 'GMF.IIGMF.KKAAFHEB.DDHEB....J.LLCCJ.'],
  [12, 'B...HHBDDDIIAA.CKLEEJCKL..JC.G...FFG'],
  [12, '.HH.D..EE.D.GFAAD.GF....CCI.BB..I...'],
  [13, 'H..BBBH..CELAA.CEL...CKK..DDIFJJGGIF'],
  [13, 'DDLJJ.KELFFMKEAABMGHHIB.G..ICCG.....'],
  [13, '...FFI..BBBI..EAAI..EGCC...GDD...GHH'],
  [14, '..IFF...I...AAHD..B.HD.GBEEC.GB..C..'],
  [14, 'H..E..H..E.FHAAE.FG....IGCJBBI.CJDD.'],
  [14, '.F.HHH.FCELLAACEJKB.CEJKB...D.IIGGD.'],
  [14, '.BHH...BDD.J..FAAJ..FGGJ..FCKK.IICEE'],
  [14, 'EEHCC...H...AAH.F....DF.GBBDF.G.....'],
  [14, 'D...BBD...ICDAA.IC.EEEI...FGG.HHF...'],
  [14, '.IGG.F.I.BBFDAAH..D..H.C...E.C...E..'],
  [14, '.BHHH.IB....IAAJDECCCJDE..KGGGLLK.FF'],
  [15, '.GGG.DL.MCCDLIMAAD.IHBE.JFHBE.JFHBKK'],
  [15, '.DICC..DIF..AABF..G.BE..GHHEJ.....J.'],
  [15, 'DD.B..LLLBKKIAAB..I.CJJGFHC..GFHC.EE'],
  [15, 'E.....E.CCKHAAD.KH..DIIGBBBJ.GFFFJ..'],
  [15, '........BJJ.AABG..F.BGC.FDDECH.IIE.H'],
  [16, 'EKFFL.EKD.LGAADI.GC.DI..C..BJ.CHHBJ.'],
  [16, 'HDDCCCH.JJ..AAEI..GGEI...BBB...FF.KK'],
  [16, 'BBE.....E...AAD...G.D.F.GCCHF....HF.'],
  [16, 'G..KEEG.JK.DG.JAADCCHHFDBBBLF....LII'],
  [16, '.G.....GEEE.AAB.F.DDBHF.CJJHI.C...I.'],
  [17, 'EBBII.E..DLLAAKD.H.JKCCH.JFFFH.GG...'],
  [17, '.GGGKK..J.EEAAJB..CDDB.ICHHB.I..FFF.'],
  [17, '.IGGGH.IK..HAAKC.EDDDC.EF..BBBF...JJ'],
  [17, 'GC.HHKGCB..KAABJDIF.BJDIF..E.I...ELL'],
  [17, 'LLEEJK.MMFJKGAAF..GIIBB...CHDD..CH..'],
  [17, '..KK.DFFEEEDJLAAGHJL..GH..B.II..BCCC'],
  [17, '.IFDDDKIFGEEKAAGJM...GJM....BLHHCCBL'],
  [18, 'JKGGBBJKI.DDAAI..C....EC.HHHEC...FFF'],
  [18, 'EGII..EG.CLLEAAC.HFFBC.H..BJJJ.KKDD.'],
  [18, 'K..E..K.JEHHAAJB..GGCB...LCIID.L.FFD'],
  [18, 'IIBD....BD..CAADE.C...E.CGFFE..GHH..'],
  [19, 'GLM.JJGLM....LAABEKKIDBE..IDFF.CCHH.'],
  [19, '..EK....EK.IAADFBIG.DFB.GHJJBL.HCCCL'],
  [20, 'G.H.KKG.H.CCAAH..J...BEJDDDBEF..II.F'],
  [20, 'IDDCG.IJJCG.AAHC....H..F.LEBBF.LEKKK'],
  [20, 'DDKH...CKHLL.CAAGI.FFMGI...MEE.JJJBB'],
  [22, '.JCCD.LJHHD.LAAB..LGGB....IKFFEEIK..'],
  [23, '.F..DDJF..LKJFAALKECCI.KE.BIHH..BGGG'],
  [29, 'G.HDDIG.HK.ILAAK..LFFF.JCCB..J..B.EE'],
];

/** Two yards per level; endless draws from the hardest third. */
export function yardFor(level: number, rng: () => number): { par: number; yard: string } {
  const n = YARDS.length;
  const i = level < LEVELS ? Math.min(n - 1, level * 2 + 1) : n - 1 - Math.floor(rng() * (n / 3));
  const [par, yard] = YARDS[i]!;
  return { par, yard };
}
