import { prisma } from "./lib/prisma.js";

const criteria = [
  // FUNDAMENTAL & QUANTITATIVE
  {
    category: "Fundamental & Quantitative",
    key: "REVENUE",
    name: "Revenue",
    weight: 17,
    description: "Revenue growth, consistency and business expansion.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "EARNINGS",
    name: "Earnings",
    weight: 17,
    description: "Earnings growth, profitability and sustainability.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "CASH_FLOW",
    name: "Cash Flow",
    weight: 17,
    description: "Operating cash flow, free cash flow and cash generation.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "VALUATION",
    name: "Valuation",
    weight: 17,
    description:
      "Valuation relative to growth, intrinsic value and expectations.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "DEBT",
    name: "Debt",
    weight: 12,
    description: "Debt levels, liquidity and financial risk.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "CAPITAL_EFFICIENCY",
    name: "Capital Efficiency",
    weight: 10,
    description:
      "Returns on invested capital and capital allocation efficiency.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "SHAREHOLDER",
    name: "Shareholder",
    weight: 6,
    description: "Share dilution, buybacks and shareholder value creation.",
  },
  {
    category: "Fundamental & Quantitative",
    key: "DIVIDENDS",
    name: "Dividends",
    weight: 4,
    description: "Dividend sustainability and distribution.",
  },

  // MARKET & TECHNICAL
  {
    category: "Market & Technical",
    key: "PRICE",
    name: "Price",
    weight: 25,
    description: "Price behaviour and technical positioning.",
  },
  {
    category: "Market & Technical",
    key: "RELATIVE_STRENGTH",
    name: "Relative Strength",
    weight: 20,
    description: "Relative performance against relevant benchmarks.",
  },
  {
    category: "Market & Technical",
    key: "MOMENTUM",
    name: "Momentum",
    weight: 15,
    description: "Momentum indicators and direction.",
  },
  {
    category: "Market & Technical",
    key: "TREND",
    name: "Trend",
    weight: 15,
    description: "Trend structure and confirmation.",
  },
  {
    category: "Market & Technical",
    key: "VOLUME",
    name: "Volume",
    weight: 15,
    description: "Trading volume and participation.",
  },
  {
    category: "Market & Technical",
    key: "VOLATILITY",
    name: "Volatility",
    weight: 10,
    description: "Volatility characteristics and risk.",
  },

  // QUALITATIVE
  {
    category: "Qualitative",
    key: "MOAT",
    name: "Moat",
    weight: 25,
    description: "Competitive advantages and defensibility.",
  },
  {
    category: "Qualitative",
    key: "REVENUE_QUALITY",
    name: "Revenue Quality",
    weight: 20,
    description: "Revenue durability, recurring nature and customer quality.",
  },
  {
    category: "Qualitative",
    key: "MANAGEMENT",
    name: "Management",
    weight: 20,
    description: "Management quality, execution and capital allocation.",
  },
  {
    category: "Qualitative",
    key: "PRODUCT_INNOVATION",
    name: "Product & Innovation",
    weight: 15,
    description: "Product competitiveness, innovation and development.",
  },
  {
    category: "Qualitative",
    key: "INDUSTRY_POSITIONING",
    name: "Industry Positioning",
    weight: 20,
    description:
      "Industry position, competitive landscape and structural opportunities.",
  },

  // NEWS & DEVELOPMENTS
  {
    category: "News & Developments",
    key: "RELEVANCE",
    name: "Relevance",
    weight: 100 / 3,
    description: "Relevance of the development to the investment.",
  },
  {
    category: "News & Developments",
    key: "FINANCIAL_IMPACT",
    name: "Financial Impact",
    weight: 100 / 3,
    description: "Expected financial impact of the development.",
  },
  {
    category: "News & Developments",
    key: "EXPECTATIONS_SURPRISE",
    name: "Expectations & Surprise",
    weight: 100 / 3,
    description: "How the development compares with market expectations.",
  },

  // FORECAST & EXPECTATIONS
  {
    category: "Forecast & Expectations",
    key: "ANALYST_FORECAST",
    name: "Analyst Forecast",
    weight: 100 / 3,
    description:
      "Likelihood of favourable outcomes based on analyst estimates and expectations.",
  },
  {
    category: "Forecast & Expectations",
    key: "MANAGEMENT_GUIDANCE",
    name: "Management Guidance",
    weight: 100 / 3,
    description:
      "Likelihood of favourable outcomes based on management guidance.",
  },
  {
    category: "Forecast & Expectations",
    key: "SPDE_PROJECTION",
    name: "SPDE Projection",
    weight: 100 / 3,
    description: "Independent SPDE assessment of likely future outcomes.",
  },
];

async function main() {
  for (const item of criteria) {
    await prisma.criterionDefinition.upsert({
      where: {
        category_key: {
          category: item.category,
          key: item.key,
        },
      },
      update: {
        name: item.name,
        weight: item.weight,
        description: item.description,
        isActive: true,
      },
      create: {
        ...item,
        sortOrder: criteria.indexOf(item),
      },
    });
  }

  console.log(`Successfully seeded ${criteria.length} SPDE criteria.`);
}

main()
  .catch((error) => {
    console.error("SPDE seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
