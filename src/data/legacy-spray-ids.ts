// Spray schedule events used to be keyed by task index (`spray::${stageId}::${index}`).
// Since the sourced stage-protection guides they are keyed by threat
// (`spray::${stageId}::${threatId}`). This maps each old event to the new event for the
// same stage and the same pest/disease, so a farmer's earlier "done" mark still counts.
// Old events with no clear equivalent (general IPM checks, bird scaring, a threat the
// new guide no longer schedules in that stage) are left out on purpose.
// Old indices refer to the frozen list in legacy-task-titles.ts.
export const LEGACY_SPRAY_IDS: Record<string, Record<string, string>> = {
  "বোরো ধান": {
    "spray::vegetative::4": "spray::vegetative::rice-stem-borer",
    "spray::panicle::1": "spray::panicle::rice-blast",
    "spray::ripening::1": "spray::ripening::rice-bph",
  },
  ভুট্টা: { "spray::vegetative::1": "spray::vegetative::maize-caterpillar" },
  ফুলকপি: { "spray::vegetative::0": "spray::vegetative::cauli-caterpillar" },
  বেগুন: {
    "spray::vegetative::0": "spray::vegetative::brinjal-fsb",
    "spray::flowering::0": "spray::flowering::brinjal-fsb",
  },
  মরিচ: {
    "spray::vegetative::0": "spray::vegetative::chilli-thrips",
    "spray::flowering::1": "spray::flowering::chilli-anthracnose",
  },
  ঢেঁড়স: { "spray::vegetative::1": "spray::vegetative::okra-yvmv" },
  "মিষ্টি কুমড়া": { "spray::vegetative::1": "spray::vegetative::pumpkin-powdery" },
  বরবটি: { "spray::vegetative::1": "spray::vegetative::yardlong-aphid" },
  আলু: {
    "spray::emergence::0": "spray::emergence::potato-early-blight",
    "spray::hilling::2": "spray::hilling::potato-late-blight",
  },
  সরিষা: { "spray::vegetative::1": "spray::vegetative::mustard-aphid" },
  চিনাবাদাম: { "spray::vegetative::1": "spray::vegetative::groundnut-tikka" },
  আদা: { "spray::vegetative::2": "spray::vegetative::ginger-rhizome-rot" },
  পেঁয়াজ: {
    "spray::vegetative::1": "spray::vegetative::onion-thrips",
    "spray::vegetative::2": "spray::vegetative::onion-purple-blotch",
  },
  রসুন: { "spray::vegetative::1": "spray::vegetative::garlic-purple-blotch" },
  পেঁপে: {
    "spray::vegetative::1": "spray::vegetative::papaya-mealybug",
    "spray::flowering::1": "spray::flowering::papaya-mosaic",
    "spray::fruit-growth::1": "spray::fruit-growth::papaya-foot-rot",
  },
  ক্যাপসিকাম: { "spray::vegetative::2": "spray::vegetative::capsicum-thrips" },
};
