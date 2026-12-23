import { describe, expect, it } from 'vitest';
import { allWords, makeDictionary } from '../anagram-rush/logic';
import { SEEDS, THREE } from './words-anagram';
import * as four from './words-en4';
import * as five from './words-en5';

/** Rude words and slurs that the games must never accept, suggest or show. */
const RUDE = new Set(
  `
    FUCK SHIT CUNT COCK DICK TITS TITTY TWAT PISS CUMS CUM FAG FAGS FAGOT DYKE DYKES GOOK COON SPIC KIKE
    WOP WOPS SLUT SLUTS CRAP TURD ARSE BOOB BOOBS MILF PORN PORNO RAPE RAPED RAPES TARD HOMO LEZ LESBO
    LEZZY PUSSY BITCH BONER WHORE PENIS PENES VULVA VAGINA SPERM SEMEN PUBIC PUBES ANUS ANAL NIGGA
    NIGGER NEGRO DARKY DARKIE PAKI WOG WOGS HONKY DAGO DAGOS CHINK SQUAW GYPSY GIPSY GYP GYPS JAP JAPS
    JEWED TIT ASS ASSES WANK WANKS PRICK PRICKS CLIT DILDO HYMEN LABIA HOOKER TRANNY RETARD SHAT SHITS
    PISSY PUSSIES HORNY NYMPHO JIZZ SKANK SPUNK WETBACK SCROTE FUCKS CUNTS DICKS COCKS TWATS JISM POOF
    POOFS POOFY QUIM BUGGER FANNY SMUT SMUTTY ORGY BIMBO TESTES COITUS HUSSY KRAUT LIMEY RAPIST RECTUM
    INCEST TAMPON
  `.trim().split(/\s+/),
);

const cut = (s: string, n: number) => s.match(new RegExp(`.{${n}}`, 'g')) ?? [];
const rude = (words: string[]) => words.filter((w) => RUDE.has(w));

describe('word lists', () => {
  const lists: [string, string[], number][] = [
    ['three', cut(THREE, 3), THREE.length / 3],
    ['four, common', cut(four.COMMON, 4), four.COMMON.length / 4],
    ['four, extra', cut(four.EXTRA, 4), four.EXTRA.length / 4],
    ['five, answers', cut(five.ANSWERS, 5), five.ANSWERS.length / 5],
    ['five, extra', cut(five.EXTRA, 5), five.EXTRA.length / 5],
    ['six', cut(SEEDS, 6), SEEDS.length / 6],
  ];
  it.each(lists)('%s: whole words, no repeats, nothing rude', (_name, words, n) => {
    expect(words).toHaveLength(n);
    expect(new Set(words).size).toBe(n);
    expect(rude(words)).toEqual([]);
  });

  it('Anagram Rush never reveals a rude word, plurals included', () => {
    const seeds = cut(SEEDS, 6);
    const dict = makeDictionary(cut(THREE, 3), [...cut(four.COMMON, 4), ...cut(four.EXTRA, 4)], [...cut(five.ANSWERS, 5), ...cut(five.EXTRA, 5)], seeds);
    for (const s of seeds) expect(rude(allWords(dict, s)), s).toEqual([]);
  });
});
