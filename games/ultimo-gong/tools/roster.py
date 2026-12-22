"""Physique and face of every boxer in Ultimo Gong.

All characters are original. Values are morph weights on the CC0 base mesh.
`H` is the final height in metres. `body` feeds mh.adult(); `det` feeds
mh.detail(). k1/k2 sharpen the muscles.
"""

# Shared athletic starting point, then each boxer moves away from it.
ATHLETE = {
    "torso/torso-muscle-pectoral": 0.35,
    "torso/torso-muscle-dorsi": 0.6,
    "torso/torso-vshape": 0.3,
    "*armslegs/upperarm-muscle": 0.35,
    "*armslegs/upperarm-shoulder-muscle": 0.5,
    "*armslegs/lowerarm-muscle": 0.45,
    "neck/neck-scale-horiz": 0.35,
    "neck/neck-scale-depth": 0.2,
    "stomach/stomach-tone": 1.0,
    "*armslegs/upperleg-muscle": 0.2,
    "*armslegs/lowerleg-muscle": 0.2,
}

ROSTER = {
    # ---- the player's four looks -------------------------------------------------
    "p_nino": {
        "H": 1.80,
        "body": dict(race={"caucasian": 1}, muscle=0.92, weight=-0.3, ideal=0.75, height=0.05),
        "det": {"nose/nose-hump": 0.35, "chin/chin-prominent": 0.25, "*cheek/cheek-bones": 0.3,
                "mouth/mouth-scale-horiz": 0.15, "head/head-rectangular": 0.25},
    },
    "p_malik": {
        "H": 1.83,
        "body": dict(race={"african": 1}, muscle=0.95, weight=-0.3, ideal=0.75, height=0.1),
        "det": {"*cheek/cheek-bones": 0.35, "chin/chin-width": 0.2, "nose/nose-scale-horiz": -0.2,
                "head/head-oval": 0.4},
    },
    "p_kenji": {
        "H": 1.76,
        "body": dict(race={"asian": 1}, muscle=0.9, weight=-0.3, ideal=0.75, height=-0.05),
        "det": {"head/head-diamond": 0.35, "chin/chin-width": 0.15, "nose/nose-scale-horiz": -0.15,
                "*eyes/eye-height2": 0.25},
    },
    "p_rocco": {
        "H": 1.79,
        "body": dict(race={"caucasian": 0.6, "african": 0.4}, muscle=0.95, weight=0.2, ideal=0.6, height=0.0),
        "det": {"head/head-square": 0.5, "nose/nose-width2": 0.4, "chin/chin-width": 0.4,
                "neck/neck-scale-horiz": 0.6, "eyebrows/eyebrows-trans": -0.4},
    },
    # ---- circuit 1: Porto Vecchio --------------------------------------------------
    "bullone": {  # stocky dockyard mechanic with a broken nose
        "H": 1.75,
        "body": dict(race={"caucasian": 1}, muscle=0.6, weight=0.75, ideal=0.2, height=-0.25, age=0.35),
        "det": {"head/head-round": 0.7, "head/head-fat": 0.5, "nose/nose-volume": 0.6, "nose/nose-hump": 0.6,
                "nose/nose-scale-horiz": 0.45, "neck/neck-double": 0.35, "stomach/stomach-tone": -0.2,
                "stomach/stomach-pregnant": 0.18, "chin/chin-width": 0.4, "*ears/ear-wing": 0.5,
                "torso/torso-vshape": -0.2, "eyebrows/eyebrows-trans": -0.3},
        "k1": 0.12, "k2": 0.35,
    },
    "metronomo": {  # tall, lean, long-necked jabber
        "H": 1.92,
        "body": dict(race={"caucasian": 0.75, "african": 0.25}, muscle=0.72, weight=-0.6, ideal=0.8, height=0.32),
        "det": {"head/head-oval": 0.6, "nose/nose-hump": 0.5, "nose/nose-scale-vert": 0.35,
                "*cheek/cheek-bones": 0.45, "head/head-fat": -0.4, "neck/neck-scale-vert": 0.35,
                "chin/chin-width": -0.25, "*armslegs/lowerarm-scale-vert": 0.35,
                "*armslegs/upperarm-muscle": 0.1},
        "k1": 0.3, "k2": 0.7,
    },
    "gru": {  # two-metre crane operator, huge jaw
        "H": 2.03,
        "body": dict(race={"caucasian": 1}, muscle=0.95, weight=0.35, ideal=0.35, height=0.75, age=0.12),
        "det": {"head/head-rectangular": 0.7, "chin/chin-width": 0.8, "chin/chin-prominent": 0.6,
                "chin/chin-height": 0.5, "forehead/forehead-nubian": 0.3, "eyebrows/eyebrows-trans": -0.7,
                "eyebrows/eyebrows-angle": -0.3, "nose/nose-scale-vert": 0.3, "nose/nose-width1": 0.5,
                "*armslegs/upperarm-scale-vert": 0.45, "*armslegs/lowerarm-scale-vert": 0.5,
                "*armslegs/upperarm-shoulder-muscle": 0.8, "neck/neck-scale-horiz": 0.8,
                "torso/torso-scale-horiz": 0.4, "torso/torso-vshape": 0.5},
        "k1": 0.25, "k2": 0.6,
    },
    # ---- circuit 2: Mercato Coperto ------------------------------------------------
    "volpe": {  # wiry trickster, sharp features
        "H": 1.77,
        "body": dict(race={"caucasian": 1}, muscle=0.78, weight=-0.55, ideal=0.75, height=0.0),
        "det": {"head/head-invertedtriangular": 0.8, "nose/nose-scale-depth": 0.4, "nose/nose-point": 0.5,
                "nose/nose-scale-horiz": -0.35, "chin/chin-triangle": 0.6, "*cheek/cheek-bones": 0.5,
                "head/head-fat": -0.5, "eyebrows/eyebrows-angle": 0.6, "*eyes/eye-corner2": 0.5,
                "mouth/mouth-angles": 0.45, "*ears/ear-shape-pointed": 0.6},
        "k1": 0.3, "k2": 0.7,
    },
    "tamburo": {  # compact power, barrel chest
        "H": 1.76,
        "body": dict(race={"african": 1}, muscle=1.0, weight=0.15, ideal=0.6, height=-0.2),
        "det": {"head/head-round": 0.35, "head/head-square": 0.3, "chin/chin-width": 0.35,
                "neck/neck-scale-horiz": 0.85, "torso/torso-scale-depth": 0.35,
                "*armslegs/upperarm-muscle": 0.75, "*armslegs/upperarm-shoulder-muscle": 0.9,
                "torso/torso-muscle-pectoral": 0.6, "mouth/mouth-scale-horiz": 0.25,
                "*cheek/cheek-volume": 0.25},
        "k1": 0.32, "k2": 0.7,
    },
    "cemento": {  # veteran wall: heavy brow, thick neck, scars
        "H": 1.83,
        "body": dict(race={"caucasian": 0.85, "asian": 0.15}, muscle=0.88, weight=0.6, ideal=0.15, height=0.05, age=0.5),
        "det": {"head/head-square": 0.9, "head/head-scale-horiz": 0.3, "chin/chin-width": 0.9,
                "chin/chin-bones": 0.6, "eyebrows/eyebrows-trans": -0.9, "forehead/forehead-trans": 0.4,
                "nose/nose-scale-horiz": 0.6, "nose/nose-compression": 0.5, "neck/neck-scale-horiz": 1.0,
                "neck/neck-scale-depth": 0.6, "neck/neck-scale-vert": -0.4, "torso/torso-scale-horiz": 0.55,
                "torso/torso-scale-depth": 0.4, "torso/torso-vshape": -0.1, "mouth/mouth-angles": -0.5,
                "stomach/stomach-tone": 0.4},
        "k1": 0.16, "k2": 0.4,
    },
    # ---- circuit 3: Teatro Imperiale -----------------------------------------------
    "specchio": {  # elegant southpaw
        "H": 1.85,
        "body": dict(race={"caucasian": 0.7, "asian": 0.3}, muscle=0.85, weight=-0.4, ideal=0.95, height=0.18),
        "det": {"head/head-oval": 0.5, "*cheek/cheek-bones": 0.55, "chin/chin-prominent": 0.3,
                "nose/nose-scale-horiz": -0.3, "nose/nose-curve": -0.2, "mouth/mouth-upperlip-volume": 0.3,
                "mouth/mouth-lowerlip-volume": 0.35, "eyebrows/eyebrows-angle": 0.25,
                "*armslegs/upperarm-muscle": 0.2},
        "k1": 0.32, "k2": 0.75,
    },
    "fulmine": {  # youngest and quickest
        "H": 1.74,
        "body": dict(race={"caucasian": 0.45, "african": 0.35, "asian": 0.2}, muscle=0.8, weight=-0.45, ideal=0.85, height=-0.08),
        "det": {"head/head-oval": 0.3, "head/head-age": -0.6, "nose/nose-scale-vert": -0.15,
                "mouth/mouth-scale-horiz": 0.3, "mouth/mouth-angles": 0.3, "*cheek/cheek-volume": 0.15,
                "chin/chin-width": -0.1, "*eyes/eye-scale": 0.25},
        "k1": 0.3, "k2": 0.75,
    },
    "santoro": {  # the last king
        "H": 1.89,
        "body": dict(race={"caucasian": 1}, muscle=1.0, weight=0.05, ideal=0.8, height=0.28, age=0.28),
        "det": {"head/head-rectangular": 0.5, "chin/chin-prominent": 0.5, "chin/chin-width": 0.4,
                "chin/chin-cleft": 0.6, "nose/nose-greek": 0.6, "nose/nose-scale-vert": 0.2,
                "*cheek/cheek-bones": 0.6, "eyebrows/eyebrows-trans": -0.35, "eyebrows/eyebrows-angle": -0.2,
                "neck/neck-scale-horiz": 0.65, "*armslegs/upperarm-muscle": 0.6,
                "*armslegs/upperarm-shoulder-muscle": 0.8, "torso/torso-vshape": 0.55,
                "torso/torso-muscle-dorsi": 0.9},
        "k1": 0.34, "k2": 0.8,
    },
    # ---- not boxers: `soft` skips the athletic base --------------------------------------
    "ada": {  # the coach: 68, former champion, never sat down since
        "H": 1.67,
        "soft": True, "drape": True,
        "body": dict(sex="female", race={"caucasian": 1}, age=0.72, muscle=0.35, weight=-0.05, ideal=0.35, height=0.0, slight=1),
        "det": {"breast/breast-point": -1, "head/head-age": 0.45, "*cheek/cheek-bones": 0.6, "nose/nose-hump": 0.45, "nose/nose-scale-vert": 0.15,
                "chin/chin-prominent": 0.3, "chin/chin-width": 0.2, "mouth/mouth-scale-horiz": 0.2, "eyebrows/eyebrows-angle": 0.25,
                "neck/neck-double": 0.1},
        "k1": 0, "k2": 0,
    },
    "tifosa": {  # face in the crowd
        "H": 1.69,
        "soft": True, "drape": True,
        "body": dict(sex="female", race={"caucasian": 0.6, "african": 0.4}, muscle=0.1, weight=-0.15, ideal=0.5, height=0.05, slight=0.8),
        "det": {"breast/breast-point": -1},
        "k1": 0, "k2": 0,
    },
}
