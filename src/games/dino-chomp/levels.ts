/**
 * Dino Chomp worlds (original). 10 rows each; the tile legend is in ./logic.ts.
 * Edit the text directly. logic.test.ts checks that every world can be finished
 * within the jump limits, so keep gaps at most 3 tiles and climbs at most 3 tiles.
 */
export interface LevelDef {
  name: string;
  /** Gravity scale (1 = normal; lighter in space). */
  gravity?: number;
  rows: string[];
}

export const LEVELS: LevelDef[] = [
  {
    name: "Fern Forest",
    rows: [
      "                                                                                                                ",
      "                                                                                                                ",
      "                                                                                                                ",
      "                                                                                                                ",
      "                            oooo  oooo                        ooo                   v                           ",
      "           ?c?                    ----         v         ooo       ?=?         oooo                    oo       ",
      "      ooo             =                               ===                      ----         ooo                 ",
      "  S              b    =   c           m     b     K  ====  ^^         b   cc          m         b   ^       T   ",
      "##############################  ##############################   #######################  ######################",
      "##############################  ##############################   #######################  ######################",
    ],
  },
  {
    name: "Crumble Cliffs",
    rows: [
      "                                                                                                                ",
      "                                                                                                                ",
      "                                 oooc                                                                           ",
      "                            ooo     ---                             v                                           ",
      "                    v ooo                   oo              ooo             ooo           v oo                  ",
      "              ooo     ---                            v   ?=?    b                   ooo                 ooo     ",
      "        ooo       ==                               =            ====                ---              ==         ",
      "  S        b      ==     ^       *    b  ^^     K ==   m        ====  b  ^       c      m        b  ===     T   ",
      "##############   ###########   #############   #############   #############   #############  ##################",
      "##############   ###########   #############   #############   #############   #############  ##################",
    ],
  },
  {
    name: "Fierce Forest",
    rows: [
      "                                                                                                                ",
      "                                                                                                                ",
      "                                                             ooo                                                ",
      "                        ooo          ooo                                                                        ",
      "          p                  p       ---    p       ooo         p               ooo  p           p              ",
      "             oo    ?c?                                    oo           ?=?                   oo          ooo    ",
      "      ooo                         cc                    ==                                c                     ",
      "  S          ~~  m    ~        b  cc ~~~ m     K b      ==~~ *    m  ~    b  ~         m  c  ~~    b   ~    T   ",
      "########################   #########################   #########################   #############################",
      "########################   #########################   #########################   #############################",
    ],
  },
  {
    name: "Star Swirl",
    gravity: 0.55,
    rows: [
      "                                                                                                                ",
      "                                                                oooo                                            ",
      "                                                                                                                ",
      "                                 oooo             ooo              ooo                ooo                       ",
      "              a ooo                       a                 a      ---     a                  a        ooo      ",
      "      ooo                    ?=?  --                                            ?=?                             ",
      "                    =                                     ===                                    ==             ",
      "  S       r         =  ^  r            c    ^^  K      r  === ^ *       r    cc    ^       r     == r       T   ",
      "################   ##############    #############   #############    ################   #######################",
      "################   ##############    #############   #############    ################   #######################",
    ],
  },
];
