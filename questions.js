// Answer and source log. Each kg value is a reference mass for scoring.
// For sports equipment with a permitted range we use its midpoint as an estimate.
const questions = [
  {
    name: "a tennis ball", icon: "tennis", kg: 0.0577,
    source: "International Tennis Federation",
    url: "https://www.itftennis.com/media/14859/2026-itf-ball-approval-procedures.pdf#page=8",
    note: "A standard ball can weigh 56.0–59.4 g. The midpoint is 57.7 g."
  },
  {
    name: "a medium peeled banana", icon: "banana", kg: 0.126,
    source: "FDA",
    url: "https://www.fda.gov/media/77402/download",
    note: "The FDA lists 126 g of edible fruit for one medium banana."
  },
  {
    name: "an iPhone 16", icon: "phone", kg: 0.17,
    source: "Apple",
    url: "https://support.apple.com/en-us/121029",
    note: "Apple lists the standard 6.1-inch iPhone 16 at 170 g."
  },
  {
    name: "a size 7 basketball", icon: "basketball", kg: 0.6,
    source: "FIBA",
    url: "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-official-basketball-rules-and-basketball-equipment.pdf",
    note: "The midpoint of the 580–620 g range for a size 7 ball is 600 g."
  },
  {
    name: "a US quarter", icon: "coin", kg: 0.00567,
    source: "US Mint",
    url: "https://www.usmint.gov/semiquincentennial-quarters-2026-rolls-and-bags-declaration-of-independence-26SQRE.html",
    note: "The 2026 Declaration of Independence quarter weighs 5.67 g."
  },
  {
    name: "a 2022 MacBook Air", icon: "laptop", kg: 1.24,
    source: "Apple",
    url: "https://support.apple.com/en-us/111867",
    note: "Apple lists the 2022 M2 model at 1.24 kg."
  },
  {
    name: "a large apple", icon: "apple", kg: 0.242,
    source: "FDA",
    url: "https://www.fda.gov/media/77402/download",
    note: "The FDA lists 242 g of edible fruit for one large apple."
  },
  {
    name: "a regulation baseball", icon: "baseball", kg: 0.14529,
    source: "Major League Baseball",
    url: "https://content.mlb.com/documents/2/2/4/305750224/2019_Official_Baseball_Rules_FINAL_.pdf#page=17",
    note: "Rule 3.01 allows 5–5.25 oz. The midpoint is 5.125 oz, about 145.29 g."
  },
  {
    name: "a medium UK egg", icon: "egg", kg: 0.058,
    source: "British Egg Information Service",
    url: "https://www.egginfo.co.uk/egg-nutrition-and-health/egg-nutrition-information/white-and-yolk/egg-white-weight",
    note: "The reference weight for a medium egg in its shell is 58 g."
  },
  {
    name: "a 10th-gen Wi-Fi iPad", icon: "tablet", kg: 0.477,
    source: "Apple",
    url: "https://support.apple.com/en-us/111840",
    note: "Apple lists the 2022 Wi-Fi model at 477 g."
  },
  {
    name: "a regulation soccer ball", icon: "soccer", kg: 0.43,
    source: "IFAB",
    url: "https://www.theifab.com/laws/2025-26/the-ball/",
    note: "At kickoff the ball must weigh 410–450 g. The midpoint is 430 g."
  },
  {
    name: "a standard Hershey’s milk chocolate bar", icon: "chocolate", kg: 0.043,
    source: "Hershey",
    url: "https://www.hersheyland.com/products/hersheys-milk-chocolate-candy-bar-1-55-oz.html",
    note: "The US nutrition label lists 43 g for one standard bar."
  },
  {
    name: "an Energizer MAX AA battery", icon: "battery", kg: 0.023,
    source: "Energizer",
    url: "https://data.energizer.com/pdfs/E91NA0426.pdf",
    note: "Energizer lists a typical weight of 23 g for its E91 alkaline cell."
  },
];

questions.push(...commonAnimals, ...wholeFoods, ...devices);
for (const [name, kg] of household) {
  questions.push({
    name, kg, icon: '🏠', source: 'MRWA',
    url: 'https://www.merseysidewda.gov.uk/wp-content/uploads/2024/01/Average-weights-of-materials.pdf',
    note: 'This is the estimated average for this household item in the MRWA reference table.'
  });
}

for (const [category, rows] of Object.entries({gear, decor, accessories, furniture})) {
  for (const [name, pounds, asin, icon] of rows) {
    questions.push({
      name, icon, category, asin, kg: pounds * 0.45359237,
      source: 'Amazon Berkeley Objects',
      url: 'https://amazon-berkeley-objects.s3.amazonaws.com/index.html',
      note: `Item ${asin} lists ${Number(pounds.toPrecision(5))} lb. Other models may differ.`
    });
  }
}
