import type { QuizQuestion } from '../types/exam';

export const microeconomicsQuestions: QuizQuestion[] = [
  {
    id: 1,
    prompt: 'Opportunity cost is defined as the value of:',
    options: [
      { key: 'A', text: 'All alternatives given up when making a choice' },
      { key: 'B', text: 'The single next-best alternative forgone when choosing one option over another' },
      { key: 'C', text: 'Only the direct cash expenditure recorded in accounting ledgers' },
      { key: 'D', text: 'Sunk historical costs that cannot be recovered' },
    ],
    correctOption: 'B',
  },
  {
    id: 2,
    prompt: 'Holding all other factors constant (ceteris paribus), a fall in the price of a normal good causes:',
    options: [
      { key: 'A', text: 'A leftward shift of the entire demand curve' },
      { key: 'B', text: 'A downward movement along the existing demand curve (an increase in quantity demanded)' },
      { key: 'C', text: 'A rightward shift of the supply curve' },
      { key: 'D', text: 'A decrease in consumer surplus' },
    ],
    correctOption: 'B',
  },
  {
    id: 3,
    prompt: 'When the price elasticity of demand for a product is greater than 1 in absolute value (|Ed| > 1), raising its price will:',
    options: [
      { key: 'A', text: 'Increase total revenue' },
      { key: 'B', text: 'Leave total revenue unchanged' },
      { key: 'C', text: 'Decrease total revenue' },
      { key: 'D', text: 'Eliminate fixed costs' },
      { key: 'E', text: 'Turn the good into an inferior good' },
    ],
    correctOption: 'C',
  },
  {
    id: 4,
    prompt: 'If a 10% rise in consumer income leads to a 4% fall in the demand for a good, that good is classified as:',
    options: [
      { key: 'A', text: 'A luxury good' },
      { key: 'B', text: 'A normal necessity' },
      { key: 'C', text: 'An inferior good' },
      { key: 'D', text: 'A complementary good' },
    ],
    correctOption: 'C',
  },
  {
    id: 5,
    prompt: 'A binding price ceiling set below the market equilibrium price typically results in:',
    options: [
      { key: 'A', text: 'A persistent market surplus' },
      { key: 'B', text: 'A persistent market shortage (excess demand)' },
      { key: 'C', text: 'Zero deadweight loss' },
      { key: 'D', text: 'Higher producer surplus for all sellers' },
    ],
    correctOption: 'B',
  },
  {
    id: 6,
    prompt: 'In the short run, the Law of Diminishing Marginal Returns states that adding more units of a variable input to a fixed input eventually causes:',
    options: [
      { key: 'A', text: 'Total fixed cost to rise sharply' },
      { key: 'B', text: 'Marginal product of the variable input to decline' },
      { key: 'C', text: 'Average fixed cost to increase' },
      { key: 'D', text: 'Economies of scale to double' },
    ],
    correctOption: 'B',
  },
  {
    id: 7,
    prompt: 'A profit-maximizing firm in any market structure produces at the output level where:',
    options: [
      { key: 'A', text: 'Total revenue is at its absolute maximum' },
      { key: 'B', text: 'Marginal revenue equals marginal cost (MR = MC), with MC rising' },
      { key: 'C', text: 'Average total cost equals zero' },
      { key: 'D', text: 'Fixed cost equals variable cost' },
      { key: 'E', text: 'Price equals average fixed cost' },
    ],
    correctOption: 'B',
  },
  {
    id: 8,
    prompt: 'Which feature is characteristic of a perfectly competitive market?',
    options: [
      { key: 'A', text: 'High barriers to entry and differentiated branding' },
      { key: 'B', text: 'Many buyers and sellers trading homogeneous products as price takers' },
      { key: 'C', text: 'A single firm controlling total industry output' },
      { key: 'D', text: 'Strategic interdependence among three dominant rivals' },
    ],
    correctOption: 'B',
  },
  {
    id: 9,
    prompt: 'When two goods have a positive cross-price elasticity of demand, they are:',
    options: [
      { key: 'A', text: 'Complements' },
      { key: 'B', text: 'Substitutes' },
      { key: 'C', text: 'Unrelated goods' },
      { key: 'D', text: 'Public goods' },
    ],
    correctOption: 'B',
  },
  {
    id: 10,
    prompt: 'In the short run, a competitive firm should shut down immediately if market price falls below:',
    options: [
      { key: 'A', text: 'Minimum average total cost' },
      { key: 'B', text: 'Minimum average variable cost' },
      { key: 'C', text: 'Average fixed cost' },
      { key: 'D', text: 'Marginal revenue' },
    ],
    correctOption: 'B',
  },
];

export const internationalBusinessQuestions: QuizQuestion[] = [
  {
    id: 1,
    prompt: 'International business encompasses all commercial transactions that take place:',
    options: [
      { key: 'A', text: 'Strictly between state-owned enterprises inside one country' },
      { key: 'B', text: 'Across two or more national borders involving goods, services, capital, or knowledge' },
      { key: 'C', text: 'Only within domestic retail markets' },
      { key: 'D', text: 'Exclusively through maritime freight carriers' },
    ],
    correctOption: 'B',
  },
  {
    id: 2,
    prompt: 'David Ricardo’s theory of comparative advantage holds that countries gain from trade when each specializes in producing goods with:',
    options: [
      { key: 'A', text: 'The highest absolute money price' },
      { key: 'B', text: 'The lowest relative opportunity cost' },
      { key: 'C', text: 'The largest domestic tariff barrier' },
      { key: 'D', text: 'The smallest labor force' },
    ],
    correctOption: 'B',
  },
  {
    id: 3,
    prompt: 'Which market entry mode gives a firm the highest level of equity ownership and operational control in a foreign market?',
    options: [
      { key: 'A', text: 'Indirect exporting' },
      { key: 'B', text: 'Licensing' },
      { key: 'C', text: 'Franchising' },
      { key: 'D', text: 'Wholly owned subsidiary (Greenfield or Acquisition)' },
      { key: 'E', text: 'Turnkey contracting' },
    ],
    correctOption: 'D',
  },
  {
    id: 4,
    prompt: 'Foreign Direct Investment (FDI) differs from foreign portfolio investment mainly because FDI involves:',
    options: [
      { key: 'A', text: 'Buying short-term treasury bills with zero management role' },
      { key: 'B', text: 'A lasting interest and active managerial control in an enterprise located in another economy' },
      { key: 'C', text: 'Zero exposure to host-country political risk' },
      { key: 'D', text: 'Currency speculation on spot markets only' },
    ],
    correctOption: 'B',
  },
  {
    id: 5,
    prompt: 'The African Continental Free Trade Area (AfCFTA) Secretariat is hosted in:',
    options: [
      { key: 'A', text: 'Nairobi, Kenya' },
      { key: 'B', text: 'Accra, Ghana' },
      { key: 'C', text: 'Addis Ababa, Ethiopia' },
      { key: 'D', text: 'Johannesburg, South Africa' },
    ],
    correctOption: 'B',
  },
  {
    id: 6,
    prompt: 'A quantitative limit imposed by a government on the physical volume of a good that may be imported during a period is an:',
    options: [
      { key: 'A', text: 'Ad valorem tariff' },
      { key: 'B', text: 'Import quota' },
      { key: 'C', text: 'Export subsidy' },
      { key: 'D', text: 'Anti-dumping bond' },
    ],
    correctOption: 'B',
  },
  {
    id: 7,
    prompt: 'In Geert Hofstede’s cultural dimensions framework, "Power Distance" measures:',
    options: [
      { key: 'A', text: 'Geographic distance between headquarters and subsidiaries' },
      { key: 'B', text: 'The extent to which less powerful members of society accept unequal distribution of power' },
      { key: 'C', text: 'The speed at which consumers adopt new technology' },
      { key: 'D', text: 'Preference for short-term quarterly profits over long-term growth' },
      { key: 'E', text: 'Electricity grid reliability in emerging markets' },
    ],
    correctOption: 'B',
  },
  {
    id: 8,
    prompt: 'Transaction exposure in foreign exchange risk occurs when:',
    options: [
      { key: 'A', text: 'Exchange rates change between the date a cross-border contract is agreed and the date it is settled' },
      { key: 'B', text: 'Domestic wages rise faster than inflation' },
      { key: 'C', text: 'A firm trades exclusively in its home currency' },
      { key: 'D', text: 'Tariffs are reduced under a customs union' },
    ],
    correctOption: 'A',
  },
  {
    id: 9,
    prompt: 'Which international organization primarily administers multilateral trade rules and settles trade disputes among member nations?',
    options: [
      { key: 'A', text: 'World Health Organization (WHO)' },
      { key: 'B', text: 'World Trade Organization (WTO)' },
      { key: 'C', text: 'International Maritime Organization (IMO)' },
      { key: 'D', text: 'Bank for International Settlements (BIS)' },
    ],
    correctOption: 'B',
  },
  {
    id: 10,
    prompt: 'A localization (multidomestic) strategy is most appropriate when a firm faces:',
    options: [
      { key: 'A', text: 'High pressure for local responsiveness and low pressure for global cost reductions' },
      { key: 'B', text: 'Low pressure for local responsiveness and high pressure for cost standardization' },
      { key: 'C', text: 'Identical consumer tastes and regulations worldwide' },
      { key: 'D', text: 'Zero local competition' },
    ],
    correctOption: 'A',
  },
];

export const businessInGhanaQuestions: QuizQuestion[] = [
  {
    id: 1,
    prompt: 'Which statutory agency is responsible for registering companies, partnerships, and business names in Ghana under the Companies Act, 2019 (Act 992)?',
    options: [
      { key: 'A', text: 'Ghana Revenue Authority (GRA)' },
      { key: 'B', text: 'Office of the Registrar of Companies (ORC)' },
      { key: 'C', text: 'Ghana Investment Promotion Centre (GIPC)' },
      { key: 'D', text: 'Food and Drugs Authority (FDA)' },
    ],
    correctOption: 'B',
  },
  {
    id: 2,
    prompt: 'Which form of business ownership exposes the owner to unlimited personal liability for business debts?',
    options: [
      { key: 'A', text: 'Private company limited by shares' },
      { key: 'B', text: 'Public company limited by shares' },
      { key: 'C', text: 'Sole proprietorship' },
      { key: 'D', text: 'Company limited by guarantee' },
    ],
    correctOption: 'C',
  },
  {
    id: 3,
    prompt: 'Which institution is the central bank responsible for monetary policy and banking supervision in Ghana?',
    options: [
      { key: 'A', text: 'Ghana Stock Exchange (GSE)' },
      { key: 'B', text: 'Bank of Ghana (BoG)' },
      { key: 'C', text: 'National Insurance Commission (NIC)' },
      { key: 'D', text: 'Securities and Exchange Commission (SEC)' },
      { key: 'E', text: 'Ministry of Trade and Industry' },
    ],
    correctOption: 'B',
  },
  {
    id: 4,
    prompt: 'The Ghana Investment Promotion Centre (GIPC) primarily exists to:',
    options: [
      { key: 'A', text: 'Collect Value Added Tax from local supermarkets' },
      { key: 'B', text: 'Encourage, promote, and facilitate domestic and foreign investments in Ghana' },
      { key: 'C', text: 'Issue university accreditation certificates' },
      { key: 'D', text: 'Regulate commercial aviation routes' },
    ],
    correctOption: 'B',
  },
  {
    id: 5,
    prompt: 'Micro, Small, and Medium Enterprises (MSMEs) are critical to Ghana’s economy mainly because they:',
    options: [
      { key: 'A', text: 'Are exempt from all municipal laws' },
      { key: 'B', text: 'Account for the majority of enterprises and provide substantial private-sector employment' },
      { key: 'C', text: 'Operate exclusively in crude oil refining' },
      { key: 'D', text: 'Are all listed on the main board of the Ghana Stock Exchange' },
    ],
    correctOption: 'B',
  },
  {
    id: 6,
    prompt: 'Which agency serves as Ghana’s main public body supporting entrepreneurship and MSME capacity development (formerly NBSSI)?',
    options: [
      { key: 'A', text: 'Ghana Enterprises Agency (GEA)' },
      { key: 'B', text: 'Public Utilities Regulatory Commission (PURC)' },
      { key: 'C', text: 'National Communications Authority (NCA)' },
      { key: 'D', text: 'Environmental Protection Agency (EPA)' },
    ],
    correctOption: 'A',
  },
  {
    id: 7,
    prompt: 'In Ghana, which statutory authority administers direct and indirect national taxes such as Corporate Income Tax and VAT?',
    options: [
      { key: 'A', text: 'Social Security and National Insurance Trust (SSNIT)' },
      { key: 'B', text: 'Ghana Revenue Authority (GRA)' },
      { key: 'C', text: 'Ghana Standards Authority (GSA)' },
      { key: 'D', text: 'Controller and Accountant-General’s Department' },
      { key: 'E', text: 'Ghana Statistical Service (GSS)' },
    ],
    correctOption: 'B',
  },
  {
    id: 8,
    prompt: 'A key advantage of incorporating a private company limited by shares in Ghana is:',
    options: [
      { key: 'A', text: 'Separate legal personality and limited liability for shareholders' },
      { key: 'B', text: 'Complete exemption from filing annual returns' },
      { key: 'C', text: 'Automatic financing from commercial banks without collateral' },
      { key: 'D', text: 'Zero requirement for a company secretary' },
    ],
    correctOption: 'A',
  },
  {
    id: 9,
    prompt: 'Which challenge most commonly constrains the growth of informal businesses in Ghana?',
    options: [
      { key: 'A', text: 'Excessive access to low-interest long-term credit' },
      { key: 'B', text: 'Limited access to formal credit, weak record-keeping, and high cost of capital' },
      { key: 'C', text: 'Lack of domestic consumer demand for everyday essentials' },
      { key: 'D', text: 'Prohibition of mobile money payments' },
    ],
    correctOption: 'B',
  },
  {
    id: 10,
    prompt: 'Which body regulates product safety, food, medicines, and cosmetics sold to consumers in Ghana?',
    options: [
      { key: 'A', text: 'Food and Drugs Authority (FDA)' },
      { key: 'B', text: 'Ghana Free Zones Authority (GFZA)' },
      { key: 'C', text: 'Energy Commission' },
      { key: 'D', text: 'National Pensions Regulatory Authority' },
    ],
    correctOption: 'A',
  },
];

export const orgBehaviourQuestions: QuizQuestion[] = [
  {
    id: 1,
    prompt: 'Organizational Behaviour (OB) investigates the impact that individuals, groups, and structure have on:',
    options: [
      { key: 'A', text: 'Macroeconomic interest rates' },
      { key: 'B', text: 'Behaviour within organizations for improving organizational effectiveness' },
      { key: 'C', text: 'Taxation schedules of multinational firms' },
      { key: 'D', text: 'Hardware engineering standards' },
    ],
    correctOption: 'B',
  },
  {
    id: 2,
    prompt: 'In Maslow’s Hierarchy of Needs, which category sits immediately above physiological needs?',
    options: [
      { key: 'A', text: 'Self-actualization needs' },
      { key: 'B', text: 'Esteem needs' },
      { key: 'C', text: 'Safety and security needs' },
      { key: 'D', text: 'Social belonging needs' },
    ],
    correctOption: 'C',
  },
  {
    id: 3,
    prompt: 'According to Herzberg’s Two-Factor Theory, improving hygiene factors such as pay and working conditions primarily:',
    options: [
      { key: 'A', text: 'Guarantees long-term intrinsic motivation automatically' },
      { key: 'B', text: 'Removes dissatisfaction without necessarily creating strong intrinsic motivation on its own' },
      { key: 'C', text: 'Eliminates the need for leadership' },
      { key: 'D', text: 'Replaces recognition and achievement' },
    ],
    correctOption: 'B',
  },
  {
    id: 4,
    prompt: 'Which stage of Tuckman’s group development model is characterized by intragroup conflict over roles and leadership?',
    options: [
      { key: 'A', text: 'Forming' },
      { key: 'B', text: 'Storming' },
      { key: 'C', text: 'Norming' },
      { key: 'D', text: 'Performing' },
      { key: 'E', text: 'Adjourning' },
    ],
    correctOption: 'B',
  },
  {
    id: 5,
    prompt: 'The "Halo Effect" in perception occurs when a manager:',
    options: [
      { key: 'A', text: 'Draws a broad general impression of an employee based on a single prominent trait' },
      { key: 'B', text: 'Evaluates every staff member strictly against written KPIs' },
      { key: 'C', text: 'Ignores first impressions completely' },
      { key: 'D', text: 'Delegates performance reviews to external consultants' },
    ],
    correctOption: 'A',
  },
  {
    id: 6,
    prompt: 'Transformational leaders motivate followers primarily by:',
    options: [
      { key: 'A', text: 'Relying solely on strict financial penalties' },
      { key: 'B', text: 'Inspiring a shared vision, stimulating intellectual growth, and showing individualized consideration' },
      { key: 'C', text: 'Avoiding all involvement unless crises occur' },
      { key: 'D', text: 'Micromanaging every routine task' },
    ],
    correctOption: 'B',
  },
  {
    id: 7,
    prompt: 'In Vroom’s Expectancy Theory, "Instrumentality" represents an employee’s belief that:',
    options: [
      { key: 'A', text: 'Increased effort will produce acceptable performance' },
      { key: 'B', text: 'Achieving a given performance level will lead to promised organizational rewards' },
      { key: 'C', text: 'Coworkers earn higher salaries' },
      { key: 'D', text: 'All jobs require the same skill set' },
    ],
    correctOption: 'B',
  },
  {
    id: 8,
    prompt: 'Groupthink is most likely to impair decision quality when a highly cohesive team:',
    options: [
      { key: 'A', text: 'Encourages structured devil’s advocacy and dissent' },
      { key: 'B', text: 'Values unanimity and conformity over critical evaluation of alternative courses of action' },
      { key: 'C', text: 'Consults independent outside experts' },
      { key: 'D', text: 'Uses anonymous voting before open debate' },
    ],
    correctOption: 'B',
  },
  {
    id: 9,
    prompt: 'Which base of power derives from a person’s specialized knowledge or rare technical skill?',
    options: [
      { key: 'A', text: 'Coercive power' },
      { key: 'B', text: 'Expert power' },
      { key: 'C', text: 'Legitimate power' },
      { key: 'D', text: 'Reward power' },
      { key: 'E', text: 'Positional seniority' },
    ],
    correctOption: 'B',
  },
  {
    id: 10,
    prompt: 'Organizational culture is best understood as:',
    options: [
      { key: 'A', text: 'The physical square footage of an office building' },
      { key: 'B', text: 'A system of shared values, assumptions, and norms that guides how members behave' },
      { key: 'C', text: 'Annual statutory financial statements' },
      { key: 'D', text: 'The software suite installed on company laptops' },
    ],
    correctOption: 'B',
  },
];

export const marketingQuestions: QuizQuestion[] = [
  {
    id: 1,
    prompt: 'In modern marketing, the primary goal is to:',
    options: [
      { key: 'A', text: 'Dispose of unsold factory inventory through aggressive discounting alone' },
      { key: 'B', text: 'Create superior customer value and build profitable long-term customer relationships' },
      { key: 'C', text: 'Eliminate all research before launching products' },
      { key: 'D', text: 'Focus exclusively on advertising slogans' },
    ],
    correctOption: 'B',
  },
  {
    id: 2,
    prompt: 'The traditional marketing mix (4 Ps) consists of:',
    options: [
      { key: 'A', text: 'Planning, Purchasing, Processing, and Packaging' },
      { key: 'B', text: 'Product, Price, Place, and Promotion' },
      { key: 'C', text: 'People, Profit, Policy, and Patents' },
      { key: 'D', text: 'Positioning, Publicity, Pricing, and Payroll' },
    ],
    correctOption: 'B',
  },
  {
    id: 3,
    prompt: 'Dividing a heterogeneous market into distinct groups of buyers with similar needs or characteristics is called:',
    options: [
      { key: 'A', text: 'Market segmentation' },
      { key: 'B', text: 'Market skimming' },
      { key: 'C', text: 'Channel conflict' },
      { key: 'D', text: 'Price discrimination' },
    ],
    correctOption: 'A',
  },
  {
    id: 4,
    prompt: 'Setting a high initial price for an innovative new product to capture maximum revenue from early adopters is known as:',
    options: [
      { key: 'A', text: 'Market penetration pricing' },
      { key: 'B', text: 'Market-skimming pricing' },
      { key: 'C', text: 'Loss-leader pricing' },
      { key: 'D', text: 'Cost-plus markdown pricing' },
      { key: 'E', text: 'Predatory pricing' },
    ],
    correctOption: 'B',
  },
  {
    id: 5,
    prompt: 'During which stage of the Product Life Cycle (PLC) do sales typically peak and competition intensify most sharply?',
    options: [
      { key: 'A', text: 'Introduction' },
      { key: 'B', text: 'Growth' },
      { key: 'C', text: 'Maturity' },
      { key: 'D', text: 'Decline' },
    ],
    correctOption: 'C',
  },
  {
    id: 6,
    prompt: 'Services marketing expands the 4 Ps to 7 Ps by adding:',
    options: [
      { key: 'A', text: 'Profit, Patents, and Publicity' },
      { key: 'B', text: 'People, Process, and Physical Evidence' },
      { key: 'C', text: 'Packaging, Procurement, and Logistics' },
      { key: 'D', text: 'Partners, Pricing, and Placement' },
    ],
    correctOption: 'B',
  },
  {
    id: 7,
    prompt: 'Brand positioning defines:',
    options: [
      { key: 'A', text: 'The exact shelf height in a retail warehouse' },
      { key: 'B', text: 'The clear, distinctive, and desirable place a product occupies in target consumers’ minds relative to competitors' },
      { key: 'C', text: 'The number of delivery trucks a distributor owns' },
      { key: 'D', text: 'The legal trademark registration fee' },
    ],
    correctOption: 'B',
  },
  {
    id: 8,
    prompt: 'Primary marketing research data differs from secondary data because primary data is:',
    options: [
      { key: 'A', text: 'Already published in government statistical bulletins' },
      { key: 'B', text: 'Collected firsthand specifically for the current research problem' },
      { key: 'C', text: 'Always cheaper and faster to acquire than published reports' },
      { key: 'D', text: 'Restricted to historical financial filings' },
    ],
    correctOption: 'B',
  },
  {
    id: 9,
    prompt: 'Cognitive dissonance immediately following a major purchase is also known as:',
    options: [
      { key: 'A', text: 'Need recognition' },
      { key: 'B', text: 'Post-purchase discomfort' },
      { key: 'C', text: 'Brand loyalty' },
      { key: 'D', text: 'Selective retention' },
    ],
    correctOption: 'B',
  },
  {
    id: 10,
    prompt: 'Which distribution strategy places convenience goods in as many retail outlets as possible?',
    options: [
      { key: 'A', text: 'Exclusive distribution' },
      { key: 'B', text: 'Selective distribution' },
      { key: 'C', text: 'Intensive distribution' },
      { key: 'D', text: 'Direct-only franchising' },
      { key: 'E', text: 'Consignment retailing' },
    ],
    correctOption: 'C',
  },
];
