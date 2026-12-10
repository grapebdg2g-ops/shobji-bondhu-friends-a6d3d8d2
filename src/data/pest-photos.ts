// Real, freely licensed photos (Wikimedia Commons) for pests and fungal diseases in
// the pesticide guide. Each photo was checked by eye to show the named pest or
// disease. Files live in src/assets/pests/*.webp (resized copies of the originals).
// Entries without a photo here simply show the crop icon.

export interface PestPhoto {
  src: string;
  /** Author as given on the Commons file page. */
  credit: string;
  /** Empty for owner-supplied photos. */
  license: string;
  /** Commons file page (author, licence and original); empty for owner-supplied photos. */
  url: string;
}

// @generated-imports-start
import p_bean_anthracnose from "@/assets/pests/bean-anthracnose.webp";
import p_bean_aphid from "@/assets/pests/bean-aphid.webp";
import p_bean_rust from "@/assets/pests/bean-rust.webp";
import p_brassica_alternaria from "@/assets/pests/brassica-alternaria.webp";
import p_brinjal_fsb from "@/assets/pests/brinjal-fsb.webp";
import p_broad_mite from "@/assets/pests/broad-mite.webp";
import p_cabbage_aphid from "@/assets/pests/cabbage-aphid.webp";
import p_chilli_thrips from "@/assets/pests/chilli-thrips.webp";
import p_cotton_aphid from "@/assets/pests/cotton-aphid.webp";
import p_cucurbit_downy from "@/assets/pests/cucurbit-downy.webp";
import p_cucurbit_powdery from "@/assets/pests/cucurbit-powdery.webp";
import p_cutworm from "@/assets/pests/cutworm.webp";
import p_damping_off from "@/assets/pests/damping-off.webp";
import p_dbm from "@/assets/pests/dbm.webp";
import p_epilachna from "@/assets/pests/epilachna.webp";
import p_fall_armyworm from "@/assets/pests/fall-armyworm.webp";
import p_green_peach_aphid from "@/assets/pests/green-peach-aphid.webp";
import p_groundnut_rust from "@/assets/pests/groundnut-rust.webp";
import p_groundnut_tikka from "@/assets/pests/groundnut-tikka.webp";
import p_gummy_stem from "@/assets/pests/gummy-stem.webp";
import p_hairy_caterpillar from "@/assets/pests/hairy-caterpillar.webp";
import p_helicoverpa from "@/assets/pests/helicoverpa.webp";
import p_jassid from "@/assets/pests/jassid.webp";
import p_maize_leaf_blight from "@/assets/pests/maize-leaf-blight.webp";
import p_maize_stem_borer from "@/assets/pests/maize-stem-borer.webp";
import p_melon_fruit_fly from "@/assets/pests/melon-fruit-fly.webp";
import p_mustard_alternaria from "@/assets/pests/mustard-alternaria.webp";
import p_mustard_aphid from "@/assets/pests/mustard-aphid.webp";
import p_okra_fruit_borer from "@/assets/pests/okra-fruit-borer.webp";
import p_onion_thrips from "@/assets/pests/onion-thrips.webp";
import p_papaya_foot_rot from "@/assets/pests/papaya-foot-rot.webp";
import p_papaya_mealybug from "@/assets/pests/papaya-mealybug.webp";
import p_phomopsis from "@/assets/pests/phomopsis.webp";
import p_pod_borer from "@/assets/pests/pod-borer.webp";
import p_potato_early_blight from "@/assets/pests/potato-early-blight.webp";
import p_potato_late_blight from "@/assets/pests/potato-late-blight.webp";
import p_potato_tuber_moth from "@/assets/pests/potato-tuber-moth.webp";
import p_red_pumpkin_beetle from "@/assets/pests/red-pumpkin-beetle.webp";
import p_red_spider_mite from "@/assets/pests/red-spider-mite.webp";
import p_rice_blast from "@/assets/pests/rice-blast.webp";
import p_rice_bph from "@/assets/pests/rice-bph.webp";
import p_rice_brown_spot from "@/assets/pests/rice-brown-spot.webp";
import p_rice_false_smut from "@/assets/pests/rice-false-smut.webp";
import p_rice_gandhi_bug from "@/assets/pests/rice-gandhi-bug.webp";
import p_rice_hispa from "@/assets/pests/rice-hispa.webp";
import p_rice_leaf_roller from "@/assets/pests/rice-leaf-roller.webp";
import p_rice_stem_borer from "@/assets/pests/rice-stem-borer.webp";
import p_spodoptera_litura from "@/assets/pests/spodoptera-litura.webp";
import p_tomato_early_blight from "@/assets/pests/tomato-early-blight.webp";
import p_tomato_late_blight from "@/assets/pests/tomato-late-blight.webp";
import p_wheat_aphid from "@/assets/pests/wheat-aphid.webp";
import p_wheat_leaf_blight from "@/assets/pests/wheat-leaf-blight.webp";
import p_wheat_loose_smut from "@/assets/pests/wheat-loose-smut.webp";
import p_wheat_rust from "@/assets/pests/wheat-rust.webp";
import p_whitefly from "@/assets/pests/whitefly.webp";
// @generated-imports-end

// Photos supplied by the project owner (Dec 2026); the owner is responsible for their usage rights.
import o_chilli_anthracnose from "@/assets/pests/chilli-anthracnose.webp";
import o_cowpea_rust from "@/assets/pests/cowpea-rust.webp";
import o_leaf_miner from "@/assets/pests/leaf-miner.webp";
import o_okra_powdery from "@/assets/pests/okra-powdery.webp";
import o_purple_blotch from "@/assets/pests/purple-blotch.webp";
import o_rhizome_rot from "@/assets/pests/rhizome-rot.webp";
import o_rice_bakanae from "@/assets/pests/rice-bakanae.webp";
import o_rice_gall_midge from "@/assets/pests/rice-gall-midge.webp";
import o_rice_sheath_blight from "@/assets/pests/rice-sheath-blight.webp";
import o_sesame_stem_rot from "@/assets/pests/sesame-stem-rot.webp";
import o_sunflower_alternaria from "@/assets/pests/sunflower-alternaria.webp";
import o_turmeric_leaf_spot from "@/assets/pests/turmeric-leaf-spot.webp";

const OWNER_CREDIT = "প্রকল্প মালিকের দেওয়া ছবি";

/** Photo key → photo and credit. The key is also the asset file name. */
const PHOTO_META: Record<string, PestPhoto> = {
  // @generated-meta-start
  "bean-anthracnose": { src: p_bean_anthracnose, credit: "Howard F. Schwartz, Colorado State University, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Bean_anthracnose_-_Colletotrichum_lindemuthianum_(Sacc._%26_Magnus)_Lams.-Scrib._-_5358881.png" },
  "bean-aphid": { src: p_bean_aphid, credit: "David Perez", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Aphis_craccivora_01_by-dpc.jpg" },
  "bean-rust": { src: p_bean_rust, credit: "Jerzy Opioła", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Uromyces_appendiculatus_a1_(1).jpg" },
  "brassica-alternaria": { src: p_brassica_alternaria, credit: "Seemadua, S. Department of Agriculture, Thailand", license: "CC BY 3.0 au", url: "https://commons.wikimedia.org/wiki/File:Alternaria_brassicicola_host_symptoms2.jpg" },
  "brinjal-fsb": { src: p_brinjal_fsb, credit: "Chirag85", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Leucinodes_orbonalis_(Brinjal_Fruit_Borer).jpg" },
  "broad-mite": { src: p_broad_mite, credit: "Merle Shepard, Gerald R. Carner, P.A.C. Ooi, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:5368119-PPT-broad_mite_(Polyphagotarsonemus_latus).jpg" },
  "cabbage-aphid": { src: p_cabbage_aphid, credit: "James K. Lindsey", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Brevicoryne_brassicae.-.lindsey.jpg" },
  "chilli-thrips": { src: p_chilli_thrips, credit: "余世文", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Scirtothrips_dorsalis_341599216.jpg" },
  "cotton-aphid": { src: p_cotton_aphid, credit: "Dr Lewis Wilson, CSIRO", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:CSIRO_ScienceImage_7331_Aphids_on_cotton_7.jpg" },
  "cucurbit-downy": { src: p_cucurbit_downy, credit: "Christian Hummert (Ixitixel)", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Falscher_Mehltau.jpg" },
  "cucurbit-powdery": { src: p_cucurbit_powdery, credit: "Schlaghecken Josef", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Zucchini_Echter-Mehltau_Schlaghecken.jpg" },
  "cutworm": { src: p_cutworm, credit: "W.M. Hantsbarger, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Agrotis_ipsilon_larva.jpg" },
  "damping-off": { src: p_damping_off, credit: "INAKAvillage211", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Pinus_taeda_seedling_damping_off.jpg" },
  "dbm": { src: p_dbm, credit: "Merle Shepard, Gerald R. Carner, P.A.C. Ooi, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Plutella_xylostella_caterpillar_on_cabbage_(17).jpg" },
  "epilachna": { src: p_epilachna, credit: "Summerdrought", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Henosepilachna_vigintioctopunctata_1959.jpg" },
  "fall-armyworm": { src: p_fall_armyworm, credit: "Frank Peairs, Colorado State University, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Spodoptera_frugiperda_caterpillar01.jpg" },
  "green-peach-aphid": { src: p_green_peach_aphid, credit: "Alexis", license: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Myzus_persicae_75370961.jpg" },
  "groundnut-rust": { src: p_groundnut_rust, credit: "LandCare Ltd., New Zealand", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Puccinia_arachidis2.jpg" },
  "groundnut-tikka": { src: p_groundnut_tikka, credit: "Meswaet Y, Mangelsdorff R, Yorou NS, Piepenbring M (2021) Unravelling unexplored diversity", license: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Leaf_spot_symptoms_(10.3897-mycokeys.81.67850)_Figure_14.jpg" },
  "gummy-stem": { src: p_gummy_stem, credit: "Clemson University - USDA Cooperative Extension Slide Series, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Didymella_bryoniae_Stem_Lesion.jpg" },
  "hairy-caterpillar": { src: p_hairy_caterpillar, credit: "വരി വര", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Spilosoma_obliqua_at_Padur.jpg" },
  "helicoverpa": { src: p_helicoverpa, credit: "Gyorgy Csoka, Hungary Forest Research Institute, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Helicoverpa_armigera_larva.jpg" },
  "jassid": { src: p_jassid, credit: "Hectonichus", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Cicadellidae_-_Empoasca_decipiens-1.jpg" },
  "maize-leaf-blight": { src: p_maize_leaf_blight, credit: "Jerzy Opioła", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Exserohilum_turcicum_a1_(2).jpg" },
  "maize-stem-borer": { src: p_maize_stem_borer, credit: "சிகி பாரதி", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Stem_Borer_Damage_on_Maize.jpg" },
  "melon-fruit-fly": { src: p_melon_fruit_fly, credit: "Scott Bauer, USDA Agricultural Research Service, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Melon_fly_(Bactrocera_cucurbitae).jpg" },
  "mustard-alternaria": { src: p_mustard_alternaria, credit: "Agronom", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Alternaria_brassicae_(Berk.)_Sacc._Symptoms_on_cabbage.JPG" },
  "mustard-aphid": { src: p_mustard_aphid, credit: "Alton N. Sparks, Jr., University of Georgia, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Lipaphis_erysimi.jpg" },
  "okra-fruit-borer": { src: p_okra_fruit_borer, credit: "Komal et al. (2021)", license: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Earias_vittella_(10.3897-BDJ.9.e73997)_Figure_26b.jpg" },
  "onion-thrips": { src: p_onion_thrips, credit: "Alton N. Sparks, Jr., University of Georgia, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Thrips_tabaci,_Frankliniella_occidentalis.jpg" },
  "papaya-foot-rot": { src: p_papaya_foot_rot, credit: "Scot Nelson from Honolulu, Hawaii, USA", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Phytophthora_papaya_8_(5681638616).jpg" },
  "papaya-mealybug": { src: p_papaya_mealybug, credit: "Basanagowda G", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Image_of_paracoccus_marginatus.jpg" },
  "phomopsis": { src: p_phomopsis, credit: "Scot Nelson from USA", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Eggplant_phomopsis_1_(5815759324).jpg" },
  "pod-borer": { src: p_pod_borer, credit: "Charles J. Sharp", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Mung_bean_moth_(Maruca_vitrata).jpg" },
  "potato-early-blight": { src: p_potato_early_blight, credit: "AfroBrazilian", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Alternaria_solani_01.JPG" },
  "potato-late-blight": { src: p_potato_late_blight, credit: "Howard F. Schwartz, Colorado State University, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Late_blight_on_potato_leaf_2.jpg" },
  "potato-tuber-moth": { src: p_potato_tuber_moth, credit: "Ilia Ustyantsev from Russia", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Phthorimaea_operculella_-_Potato_tuber_moth_-_%D0%9A%D0%B0%D1%80%D1%82%D0%BE%D1%84%D0%B5%D0%BB%D1%8C%D0%BD%D0%B0%D1%8F_%D0%BC%D0%BE%D0%BB%D1%8C_(27035337308).jpg" },
  "red-pumpkin-beetle": { src: p_red_pumpkin_beetle, credit: "Sahadat247", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:WLE_2026_Bangladesh_Pumpkin_beetle_Aulacophora_foveicollis_on_leaf_by_Sahadat_Hossain.jpg" },
  "red-spider-mite": { src: p_red_spider_mite, credit: "Gilles San Martin", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Tetranychus_urticae_with_silk_threads.jpg" },
  "rice-blast": { src: p_rice_blast, credit: "Yulin Jia, USDA ARS", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Rice_blast_Magnaporthe_grisea.jpg" },
  "rice-bph": { src: p_rice_bph, credit: "portioid", license: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Nilaparvata_lugens_439634058.jpg" },
  "rice-brown-spot": { src: p_rice_brown_spot, credit: "Donald Groth, Louisiana State University AgCenter", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Cochliobolus_miyabeanus.jpg" },
  "rice-false-smut": { src: p_rice_false_smut, credit: "Earlycj5", license: "CC BY-SA 3.0 us", url: "https://commons.wikimedia.org/wiki/File:U.Virens.jpg" },
  "rice-gandhi-bug": { src: p_rice_gandhi_bug, credit: "Spur08", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Leptocorisa_acuta.jpg" },
  "rice-hispa": { src: p_rice_hispa, credit: "gbohne from Berlin, Germany", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Rice_Hispa_(6282950178).jpg" },
  "rice-leaf-roller": { src: p_rice_leaf_roller, credit: "Quartl", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Rice_Leaf_Roller.JPG" },
  "rice-stem-borer": { src: p_rice_stem_borer, credit: "Md.Farhan Nabil", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Rice_yellow_stem_borer.jpg" },
  "spodoptera-litura": { src: p_spodoptera_litura, credit: "Wee Hong", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Larva_of_Spodoptera_litura_on_leaf.jpg" },
  "tomato-early-blight": { src: p_tomato_early_blight, credit: "Clemson University - USDA Cooperative Extension Slide Series, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Alternaria_solani_-_leaf_lesions.jpg" },
  "tomato-late-blight": { src: p_tomato_late_blight, credit: "Scot Nelson from Honolulu, Hawaii, USA", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Late_blight_of_tomato_caused_by_Phytophthora_infestans_(5815188381).jpg" },
  "wheat-aphid": { src: p_wheat_aphid, credit: "Frank Peairs, Colorado State University, Bugwood.org", license: "CC BY 3.0 us", url: "https://commons.wikimedia.org/wiki/File:Schizaphis_graminum_on_triticum_aestivum.jpg" },
  "wheat-leaf-blight": { src: p_wheat_leaf_blight, credit: "James Lindsey", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Cochliobolus_sativus_-_Lindsey.jpg" },
  "wheat-loose-smut": { src: p_wheat_loose_smut, credit: "Sylvie Jacquin", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Charbon_nu.jpg" },
  "wheat-rust": { src: p_wheat_rust, credit: "Rasbak", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Puccinia_recondita_f.sp._tritici_on_Triticum_aestivum,_Bruine_roest_op_gewone_tarwe.jpg" },
  "whitefly": { src: p_whitefly, credit: "CSIRO", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:CSIRO_ScienceImage_7704_Silverleaf_whitefly_Bemisia_tabaci_biotype_B.jpg" },
  // @generated-meta-end
  "chilli-anthracnose": { src: o_chilli_anthracnose, credit: OWNER_CREDIT, license: "", url: "" },
  "cowpea-rust": { src: o_cowpea_rust, credit: OWNER_CREDIT, license: "", url: "" },
  "leaf-miner": { src: o_leaf_miner, credit: OWNER_CREDIT, license: "", url: "" },
  "okra-powdery": { src: o_okra_powdery, credit: OWNER_CREDIT, license: "", url: "" },
  "purple-blotch": { src: o_purple_blotch, credit: OWNER_CREDIT, license: "", url: "" },
  "rhizome-rot": { src: o_rhizome_rot, credit: OWNER_CREDIT, license: "", url: "" },
  "rice-bakanae": { src: o_rice_bakanae, credit: OWNER_CREDIT, license: "", url: "" },
  "rice-gall-midge": { src: o_rice_gall_midge, credit: OWNER_CREDIT, license: "", url: "" },
  "rice-sheath-blight": { src: o_rice_sheath_blight, credit: OWNER_CREDIT, license: "", url: "" },
  "sesame-stem-rot": { src: o_sesame_stem_rot, credit: OWNER_CREDIT, license: "", url: "" },
  "sunflower-alternaria": { src: o_sunflower_alternaria, credit: OWNER_CREDIT, license: "", url: "" },
  "turmeric-leaf-spot": { src: o_turmeric_leaf_spot, credit: OWNER_CREDIT, license: "", url: "" },
};

/** Threat id (stage-protection) → photo key. */
const THREAT_PHOTO: Record<string, string> = {
  // Third batch (stage-protection-extra.ts): same pest, same photo.
  "leaf-miner": "leaf-miner",
  "epilachna-legume": "epilachna",
  "jassid-field": "jassid",
  "yardlong-mite": "red-spider-mite",
  "whitefly-veg": "whitefly",
  "mustard-hairy-caterpillar": "hairy-caterpillar",
  "bean-hairy-caterpillar": "hairy-caterpillar",
  "tobacco-caterpillar": "spodoptera-litura",
  "cucurbit-gummy-stem": "gummy-stem",
  "aphid-veg": "cotton-aphid",
  "mustard-cutworm": "cutworm",
  "onion-cutworm": "cutworm",
  "capsicum-damping-off": "damping-off",
  "papaya-damping-off": "damping-off",
  "okra-foot-rot": "damping-off",
  thrips: "onion-thrips",
  "mealybug-veg": "papaya-mealybug",
  "sunflower-mealybug": "papaya-mealybug",
  "groundnut-aphid": "cotton-aphid",
  "maize-aphid": "cotton-aphid",
  "leda-field": "spodoptera-litura",
  "leda-ipm": "spodoptera-litura",
  "garlic-armyworm": "spodoptera-litura",
  "fruit-borer-veg": "helicoverpa",
  "capsicum-mite": "broad-mite",
  "rice-stem-borer": "rice-stem-borer",
  "rice-bph": "rice-bph",
  "rice-leaf-roller": "rice-leaf-roller",
  "rice-hispa": "rice-hispa",
  "rice-gall-midge": "rice-gall-midge",
  "rice-gandhi-bug": "rice-gandhi-bug",
  "rice-bakanae": "rice-bakanae",
  "rice-brown-spot": "rice-brown-spot",
  "rice-blast": "rice-blast",
  "rice-sheath-blight": "rice-sheath-blight",
  "rice-false-smut": "rice-false-smut",
  "wheat-aphid": "wheat-aphid",
  "wheat-loose-smut": "wheat-loose-smut",
  "wheat-leaf-blight": "wheat-leaf-blight",
  "wheat-rust": "wheat-rust",
  "maize-cutworm": "cutworm",
  "cauli-cutworm": "cutworm",
  "cabbage-cutworm": "cutworm",
  "potato-cutworm": "cutworm",
  "watermelon-cutworm": "cutworm",
  "broccoli-cutworm": "cutworm",
  "maize-caterpillar": "fall-armyworm",
  "maize-stem-borer": "maize-stem-borer",
  "maize-leaf-blight": "maize-leaf-blight",
  "tomato-fruit-borer": "helicoverpa",
  "tomato-leaf-miner": "leaf-miner",
  "tomato-early-blight": "tomato-early-blight",
  "tomato-late-blight": "tomato-late-blight",
  "tomato-damping-off": "damping-off",
  "cauli-damping-off": "damping-off",
  "cabbage-damping-off": "damping-off",
  "chilli-damping-off": "damping-off",
  "onion-damping-off": "damping-off",
  "cauli-caterpillar": "dbm",
  "cabbage-caterpillar": "dbm",
  "broccoli-caterpillar": "spodoptera-litura",
  "cauli-aphid": "cabbage-aphid",
  "cabbage-aphid": "cabbage-aphid",
  "broccoli-aphid": "cabbage-aphid",
  "cauli-leaf-spot": "brassica-alternaria",
  "cabbage-leaf-spot": "brassica-alternaria",
  "broccoli-leaf-spot": "brassica-alternaria",
  "brinjal-fsb": "brinjal-fsb",
  "brinjal-sucking": "whitefly",
  "brinjal-epilachna": "epilachna",
  "bitter-epilachna": "epilachna",
  "pointed-epilachna": "epilachna",
  "brinjal-mite": "red-spider-mite",
  "brinjal-phomopsis": "phomopsis",
  "chilli-thrips": "chilli-thrips",
  "capsicum-thrips": "chilli-thrips",
  "chilli-mite": "broad-mite",
  "chilli-anthracnose": "chilli-anthracnose",
  "capsicum-anthracnose": "chilli-anthracnose",
  "okra-jassid": "jassid",
  "okra-fruit-borer": "okra-fruit-borer",
  "okra-powdery": "okra-powdery",
  "cucumber-red-pumpkin-beetle": "red-pumpkin-beetle",
  "bitter-red-pumpkin-beetle": "red-pumpkin-beetle",
  "bottle-red-pumpkin-beetle": "red-pumpkin-beetle",
  "pumpkin-red-pumpkin-beetle": "red-pumpkin-beetle",
  "watermelon-red-pumpkin-beetle": "red-pumpkin-beetle",
  "cucumber-aphid-whitefly": "cotton-aphid",
  "bitter-aphid": "cotton-aphid",
  "cucumber-fruit-fly": "melon-fruit-fly",
  "bitter-fruit-fly": "melon-fruit-fly",
  "bottle-fruit-fly": "melon-fruit-fly",
  "pumpkin-fruit-fly": "melon-fruit-fly",
  "pointed-fruit-fly": "melon-fruit-fly",
  "cucumber-powdery": "cucurbit-powdery",
  "bitter-powdery": "cucurbit-powdery",
  "bottle-powdery": "cucurbit-powdery",
  "pumpkin-powdery": "cucurbit-powdery",
  "cucumber-downy": "cucurbit-downy",
  "bitter-downy": "cucurbit-downy",
  "bottle-downy": "cucurbit-downy",
  "pumpkin-downy": "cucurbit-downy",
  "pointed-downy": "cucurbit-downy",
  "watermelon-downy": "cucurbit-downy",
  "cucumber-gummy-stem": "gummy-stem",
  "pointed-gummy-stem": "gummy-stem",
  "watermelon-gummy-stem": "gummy-stem",
  "bean-anthracnose": "bean-anthracnose",
  "bean-aphid": "bean-aphid",
  "yardlong-aphid": "bean-aphid",
  "bean-rust": "bean-rust",
  "yardlong-rust": "cowpea-rust",
  "bean-pod-borer": "pod-borer",
  "yardlong-pod-borer": "pod-borer",
  "potato-late-blight": "potato-late-blight",
  "potato-early-blight": "potato-early-blight",
  "potato-aphid": "green-peach-aphid",
  "capsicum-aphid": "green-peach-aphid",
  "potato-tuber-moth": "potato-tuber-moth",
  "mustard-alternaria": "mustard-alternaria",
  "mustard-aphid": "mustard-aphid",
  "groundnut-tikka": "groundnut-tikka",
  "groundnut-rust": "groundnut-rust",
  "groundnut-hairy-caterpillar": "hairy-caterpillar",
  "sesame-hairy-caterpillar": "hairy-caterpillar",
  "sunflower-hairy-caterpillar": "hairy-caterpillar",
  "sesame-stem-rot": "sesame-stem-rot",
  "sunflower-leaf-spot": "sunflower-alternaria",
  "ginger-rhizome-rot": "rhizome-rot",
  "turmeric-rhizome-rot": "rhizome-rot",
  "turmeric-leaf-spot": "turmeric-leaf-spot",
  "onion-thrips": "onion-thrips",
  "garlic-thrips": "onion-thrips",
  "onion-purple-blotch": "purple-blotch",
  "garlic-purple-blotch": "purple-blotch",
  "papaya-foot-rot": "papaya-foot-rot",
  "papaya-mealybug": "papaya-mealybug",
};

export function photoForThreat(threatId: string): PestPhoto | undefined {
  const key = THREAT_PHOTO[threatId];
  return key ? PHOTO_META[key] : undefined;
}

export const PEST_PHOTO_KEYS = Object.keys(PHOTO_META);
export const THREATS_WITH_PHOTO = THREAT_PHOTO;
