import { Tab, Tabs } from 'react-bootstrap';
import '../assets/styles/pmos-reference-guide.css';

const sources = {
    monash: { title: 'Monash: PMOS guideline and terminology', href: 'https://www.monash.edu/medicine/mchri/pcos/guideline' },
    guideline: { title: 'International evidence-based guideline (2023)', href: 'https://academic.oup.com/ejendo/article/189/2/G43/7242362' },
    inositolReview: { title: 'JCEM: inositol evidence review (2024)', href: 'https://academic.oup.com/jcem/article/109/6/1630/7504796' },
    pregnancyTrial: { title: 'JAMA: myo-inositol pregnancy trial (2025)', href: 'https://jamanetwork.com/journals/jama/fullarticle/2838634' },
    fertilityReview: { title: 'Cochrane: inositol and fertility outcomes', href: 'https://www.cochrane.org/evidence/CD012378_can-inositol-supplement-helps-control-blood-sugar-and-hormones-help-women-polycystic-ovary-syndrome' },
    nhs: { title: 'NHS: understanding PMOS and treatment options', href: 'https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/' },
    vitaminD: { title: 'NHS: vitamin D', href: 'https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/' },
    b12: { title: 'MHRA: metformin and vitamin B12', href: 'https://www.gov.uk/drug-safety-update/metformin-and-reduced-vitamin-b12-levels-new-advice-for-monitoring-patients-at-risk' },
    pregnancy: { title: 'NHS: pregnancy vitamins and supplements', href: 'https://www.nhs.uk/pregnancy/keeping-well/pregnancy-vitamins-and-supplements/' },
    iron: { title: 'NHS: iron', href: 'https://www.nhs.uk/conditions/vitamins-and-minerals/iron/' },
    omega3: { title: 'NIH: omega-3 supplements and interactions', href: 'https://ods.od.nih.gov/factsheets/Omega3FattyAcids-Consumer/?redirect=false' },
    fish: { title: 'NHS: fish and shellfish', href: 'https://www.nhs.uk/live-well/eat-well/food-types/fish-and-shellfish-nutrition/' },
    berberine: { title: 'NCCIH: berberine evidence and safety', href: 'https://www.nccih.nih.gov/health/berberine-and-weight-loss-what-you-need-to-know' },
    supplementSafety: { title: 'NCCIH: using supplements wisely', href: 'https://www.nccih.nih.gov/health/using-dietary-supplements-wisely' },
    movement: { title: 'NHS: activity guidance for adults', href: 'https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/' },
    sleep: { title: 'NHS: sleep apnoea', href: 'https://www.nhs.uk/conditions/sleep-apnoea/' },
    periods: { title: 'RCOG: periods and long-term health', href: 'https://www.rcog.org.uk/for-the-public/browse-our-patient-information/polycystic-ovary-syndrome-pcos-what-it-means-for-your-long-term-health/' },
};

type SourceId = keyof typeof sources;

function SourceLinks({ ids }: { ids: SourceId[] }) {
    return <p className="pmos-guide-citations">Sources: {ids.map((id, index) => (
        <span key={id}>{index > 0 && ' · '}<a href={sources[id].href} target="_blank" rel="noopener noreferrer" aria-label={`${sources[id].title} (opens in a new tab)`}>{sources[id].title}</a></span>
    ))}</p>;
}

const supplementIdeas: { name: string; category: string; evidence: string; nextStep: string; sources: SourceId[] }[] = [
    {
        name: 'Vitamin D', category: 'UK general health advice',
        evidence: 'Useful for bone and muscle health. NHS advice is to consider 10 micrograms (400 IU) daily in autumn and winter; some people need this all year because of limited sun exposure or darker skin.',
        nextStep: 'Check whether this applies to you and count vitamin D already in a multivitamin. Treatment for a diagnosed deficiency may use a different dose prescribed by a clinician; avoid self-prescribing high doses.',
        sources: ['vitaminD'],
    },
    {
        name: 'Vitamin B12', category: 'Check individual need',
        evidence: 'Metformin can lower B12, especially with higher doses, longer use or other risk factors, including a vegan diet. This does not mean everyone taking metformin needs a supplement.',
        nextStep: 'Ask about testing if you develop unusual tiredness, a sore tongue or pins and needles, and about monitoring if you have risk factors. Keep taking prescribed metformin unless your clinician advises otherwise.',
        sources: ['b12'],
    },
    {
        name: 'Folic acid', category: 'If planning pregnancy',
        evidence: 'NHS advice is 400 micrograms daily when trying for a baby, ideally starting 3 months before, and through the first 12 weeks of pregnancy. This supports early development; it is not a fertility treatment.',
        nextStep: 'Some people need prescribed 5 mg instead: check with your GP or midwife. During pregnancy avoid cod liver oil and supplements containing vitamin A as retinol.',
        sources: ['pregnancy'],
    },
    {
        name: 'Iron', category: 'When deficiency is suspected or confirmed',
        evidence: 'Heavy periods can increase the risk of iron deficiency. Too much supplemental iron can be harmful, and it can cause stomach upset or constipation.',
        nextStep: 'Ask a GP whether blood tests are appropriate before treating tiredness with iron. If needed, agree the dose and follow-up rather than adding it automatically. Keep iron supplements away from children.',
        sources: ['iron'],
    },
    {
        name: 'Myo-inositol / D-chiro-inositol', category: 'Limited PMOS evidence',
        evidence: 'A 2024 review of 30 trials found the evidence limited and inconclusive. Some metabolic measures may improve, but consistent symptom benefits and the best type, dose, combination or ratio have not been established.',
        nextStep: 'Discuss cost, product quality and goals with your clinician. Do not treat a marketed ratio as proven, or rely on inositol as a fertility treatment; its fertility benefits and safety remain uncertain.',
        sources: ['inositolReview', 'guideline'],
    },
    {
        name: 'Omega-3: food or supplements', category: 'Consider dietary intake',
        evidence: 'If you eat fish, NHS advice is at least 2 portions a week, including 1 of oily fish, with separate pregnancy limits. Fish oil and algal oil are supplement sources of omega-3.',
        nextStep: 'If you eat little or no fish, ask whether a supplement would fill a dietary gap rather than assuming it will treat PMOS. Check with a pharmacist if you take blood thinners; high doses can interact.',
        sources: ['fish', 'omega3'],
    },
];

const mealIdeas = [
    {
        title: 'Breakfast options', id: 'pmos-breakfast',
        meals: [
            ['Yoghurt bowl', 'Greek yoghurt, Skyr or fortified soya yoghurt with berries or apple, oats and nuts or seeds.'],
            ['Eggs or tofu on toast', 'Wholegrain toast with scrambled eggs or tofu, tomatoes and spinach.'],
            ['Overnight oats', 'Oats soaked in milk or fortified soya milk, with yoghurt, chia seeds and fruit.'],
            ['Quick smoothie', 'Blend milk or fortified soya milk, yoghurt, berries, oats and nut butter.'],
        ],
    },
    {
        title: 'Lunch and dinner options', id: 'pmos-main-meals',
        meals: [
            ['Grain bowl', 'Brown rice, quinoa or couscous with chicken, tofu or chickpeas, vegetables and an olive oil dressing.'],
            ['Jacket potato', 'A potato with its skin on, topped with beans, tuna or cottage cheese, plus salad.'],
            ['Easy tray bake', 'Salmon, chicken or tofu with potatoes and frozen or fresh vegetables.'],
            ['Lentil curry or chilli', 'Lentils or beans, tomatoes and vegetables with rice; cook extra for another meal.'],
        ],
    },
    {
        title: 'Snacks, if you want them', id: 'pmos-snacks',
        meals: [
            ['Fruit and nuts', 'An apple, pear or berries with nuts or some nut butter.'],
            ['Something savoury', 'Hummus with vegetables and wholegrain crackers, or toast with cottage cheese.'],
            ['An easy fridge option', 'Yoghurt or a boiled egg with whatever fruit or vegetables you have handy.'],
        ],
    },
];

function PMOSReferenceGuide() {
    return (
        <section id="pmos-reference-guide" className="pmos-guide" aria-labelledby="pmos-guide-title">
            <header>
                <h1 id="pmos-guide-title">PMOS Reference Guide</h1>
                <p>
                    <strong>PMOS stands for Polyendocrine Metabolic Ovarian Syndrome.</strong>
                    {' '}It is the name adopted in May 2026 for the condition previously called polycystic ovary syndrome (PCOS). You will still see both names in research and health services.
                </p>
                <SourceLinks ids={['monash']} />
                <p className="pmos-guide-note">
                    Practical ideas for adults, with UK health advice where relevant. This is a research summary, not a personal treatment plan or a clinically reviewed guide. Check supplements with a GP or pharmacist, especially if you take medicines, have other conditions, are pregnant or are trying to conceive.
                </p>
            </header>

            <Tabs
                defaultActiveKey="food"
                id="pmos-guide-tabs"
                aria-label="PMOS guide sections"
                className="pmos-guide-tabs"
                transition={false}
            >
                <Tab eventKey="food" title="Food foundations">
                    <section id="pmos-food" aria-labelledby="pmos-food-title">
                        <h2 id="pmos-food-title">Food foundations</h2>
                        <p>
                            No single diet has been shown to work best for PMOS. Choose sustainable,
                            flexible habits; health benefits are possible without weight loss.
                        </p>
                        <ul>
                            <li><strong>Include protein:</strong> beans, lentils, tofu, eggs, fish, meat or yoghurt.</li>
                            <li><strong>Choose higher-fibre carbohydrates:</strong> oats, wholegrain bread, brown rice or potatoes with their skins on.</li>
                            <li><strong>Add variety:</strong> fruit and vegetables count whether fresh, frozen or tinned.</li>
                            <li><strong>Include unsaturated fats:</strong> olive or rapeseed oil, nuts and seeds in modest amounts.</li>
                            <li><strong>Keep drinks simple:</strong> water is a useful default; have sugary drinks less often.</li>
                        </ul>
                        <p>Every meal does not need to be perfect, balance across a day or week is the goal. Carbohydrates can be part of a balanced diet.</p>
                        <SourceLinks ids={['guideline']} />
                        <p className="pmos-guide-note">
                            Planning idea: pick a protein, a carbohydrate and some fruit or vegetables.
                            Adjust amounts to your appetite. These meal suggestions are starting points,
                            not a prescribed PMOS diet.
                        </p>
                    </section>

                    <section aria-labelledby="pmos-start-title" className="pmos-guide-card">
                        <h2 id="pmos-start-title">Choose one useful starting point</h2>
                        <p>Pick the change that would make your week easier: a breakfast you enjoy, a reliable lunch or a backup dinner. Add it to your meal plan and shopping list before trying to change everything at once.</p>
                        <p>If tracking food or weight becomes stressful, keep your plan focused on meals you enjoy and ask for support from a registered dietitian.</p>
                    </section>

                </Tab>

                <Tab eventKey="meals" title="Meal ideas">
                    <section aria-labelledby="pmos-planning-title">
                        <h2 id="pmos-planning-title">Make the week easier</h2>
                        <ul>
                            <li>Choose two breakfasts and a few main meals you enjoy repeating.</li>
                            <li>Keep easy ingredients ready: frozen vegetables, tinned beans, oats, eggs or tofu.</li>
                            <li>Plan a backup meal for busy days, such as beans on toast or a microwave grain bowl.</li>
                            <li>If useful, jot down meal ideas and how they fit your routine; skip tracking that makes eating stressful.</li>
                        </ul>
                    </section>

                    <div className="pmos-guide-meals">
                        {mealIdeas.map(({ title, id, meals }) => (
                            <section key={id} id={id} aria-labelledby={`${id}-title`} className="pmos-guide-card">
                                <h2 id={`${id}-title`}>{title}</h2>
                                <ul>
                                    {meals.map(([name, description]) => (
                                        <li key={name}><strong>{name}:</strong> {description}</li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                </Tab>

                <Tab eventKey="habits" title="Everyday habits">
                    <section id="pmos-habits" aria-labelledby="pmos-habits-title">
                        <h2 id="pmos-habits-title">Everyday habits</h2>
                        <p>Start with small, manageable changes that fit your routine and build on them over time.</p>
                        <ul>
                            <li><strong>Movement:</strong> choose activities you enjoy, such as walking, dancing, cycling or swimming. Start at a comfortable pace and make movement a regular part of your day.</li>
                            <li><strong>A gradual activity goal:</strong> general adult guidance is at least 150 minutes of moderate activity or 75 minutes of vigorous activity weekly, plus strengthening activities on 2 days. Break up long periods of sitting. Adapt this to your health and ability; short sessions count.</li>
                            <li><strong>Sleep:</strong> aim for consistent bedtimes and wake-up times, and give yourself time to wind down before bed. Keep your sleeping space quiet, dark and comfortable.</li>
                            <li><strong>Wellbeing:</strong> make time for breaks, hobbies and people you enjoy spending time with. Try gentle breathing or a few quiet minutes when you feel stressed.</li>
                        </ul>
                        <SourceLinks ids={['movement']} />
                    </section>
                    <section aria-labelledby="pmos-sleep-title">
                        <h2 id="pmos-sleep-title">When tiredness needs more than a new habit</h2>
                        <p>Loud snoring, waking up gasping or persistent daytime sleepiness are reasons to speak to a GP about sleep apnoea. Do not assume ongoing exhaustion is simply part of PMOS.</p>
                        <SourceLinks ids={['sleep']} />
                    </section>
                    <section aria-labelledby="pmos-wellbeing-title">
                        <h2 id="pmos-wellbeing-title">Make emotional support part of care</h2>
                        <p>If symptoms, body image worries, anxiety or low mood are affecting daily life, ask for help. Talking therapy and support for the symptoms that bother you can be part of PMOS care.</p>
                        <SourceLinks ids={['nhs']} />
                    </section>
                </Tab>

                <Tab eventKey="supplements" title="Supplement ideas">
                    <section aria-labelledby="pmos-supplements-title">
                        <h2 id="pmos-supplements-title">A shortlist to discuss, not a shopping list</h2>
                        <p>Choose a supplement for a clear reason: general public-health advice, an identified dietary gap or a deficiency. The categories below distinguish those uses from the limited evidence for a PMOS-specific treatment. You do not need to take all of these.</p>
                    </section>
                    <div className="pmos-guide-supplements">
                        {supplementIdeas.map(supplement => (
                            <section key={supplement.name} className="pmos-guide-card" aria-label={supplement.name}>
                                <span className="pmos-guide-evidence">{supplement.category}</span>
                                <h3>{supplement.name}</h3>
                                <p>{supplement.evidence}</p>
                                <p><strong>A useful next step:</strong> {supplement.nextStep}</p>
                                <SourceLinks ids={supplement.sources} />
                            </section>
                        ))}
                    </div>
                    <section aria-labelledby="pmos-berberine-title" className="pmos-guide-note">
                        <h2 id="pmos-berberine-title">Be cautious with berberine</h2>
                        <p>This would not be a routine first choice. Weight-loss evidence is inconclusive, digestive side effects can occur and it can interact with medicines. Avoid it during pregnancy or breastfeeding; discuss safer options before trying to conceive.</p>
                        <SourceLinks ids={['berberine']} />
                    </section>
                    <section aria-labelledby="pmos-supplement-checks-title">
                        <h2 id="pmos-supplement-checks-title">Before you start</h2>
                        <ul>
                            <li>Take a photo of the full label to a pharmacist, including ingredients and amounts per daily serving.</li>
                            <li>Check for duplicate ingredients across multivitamins and blends. A higher dose is not automatically better.</li>
                            <li>Treat claims such as “hormone reset” or “natural cure” cautiously. “Natural” does not establish safety or effectiveness.</li>
                            <li>Agree what benefit you are looking for, when to review it and what side effects should make you stop and seek advice.</li>
                            <li>Tell your care team about supplements before surgery or a new prescription. Do not replace prescribed treatment with them.</li>
                        </ul>
                        <SourceLinks ids={['supplementSafety']} />
                    </section>
                </Tab>

                <Tab eventKey="care" title="Health & appointments">
                    <section aria-labelledby="pmos-health-checks-title">
                        <h2 id="pmos-health-checks-title">Useful checks to ask about</h2>
                        <p>Care can cover symptoms, metabolic health and wellbeing, whether or not pregnancy is a goal.</p>
                        <ul>
                            <li><strong>Blood pressure:</strong> usually checked yearly.</li>
                            <li><strong>Cholesterol:</strong> checked at diagnosis, then according to your results and risk.</li>
                            <li><strong>Blood sugar:</strong> assessed at diagnosis and usually every 1–3 years, according to individual risk. Ask whether an oral glucose tolerance test is appropriate; it is more accurate in PMOS than HbA1c alone.</li>
                        </ul>
                        <SourceLinks ids={['guideline']} />
                    </section>
                    <section aria-labelledby="pmos-periods-title" className="pmos-guide-note">
                        <h2 id="pmos-periods-title">Long gaps between periods deserve a plan</h2>
                        <p>If you are not using a treatment that intentionally suppresses bleeding, contact your GP if you go around 3–4 months without a period. Ask about protecting the womb lining; the right plan may include hormonal treatment. Take a pregnancy test if pregnancy is possible.</p>
                        <SourceLinks ids={['periods']} />
                    </section>
                    <section aria-labelledby="pmos-treatment-title">
                        <h2 id="pmos-treatment-title">You can ask for help with the symptoms that matter to you</h2>
                        <p>Discuss irregular periods, acne, unwanted hair, hair loss, tiredness or fertility concerns. Options can include hormonal contraception, metformin, skin or hair treatments, and fertility care. The choice depends on your goals, other conditions and pregnancy plans.</p>
                        <p>If you are trying to conceive and periods are irregular, ask when a fertility assessment would be useful rather than relying on supplements alone.</p>
                        <SourceLinks ids={['nhs']} />
                    </section>
                    <section aria-labelledby="pmos-appointment-title" className="pmos-guide-card">
                        <h2 id="pmos-appointment-title">A simple appointment checklist</h2>
                        <ul>
                            <li>Your last few period dates and the symptoms most affecting everyday life.</li>
                            <li>All medicines and supplements, with doses or label photos.</li>
                            <li>Any recent blood-test results, sleep concerns and pregnancy plans.</li>
                            <li>Questions: What are my options? What are we treating first? When should we review it? What would mean I should get help sooner?</li>
                        </ul>
                        <p>You can keep brief notes in the app if helpful. Tracking is optional; a few examples are enough to start a conversation.</p>
                    </section>
                </Tab>

                <Tab eventKey="sources" title="Research & sources">
                    <section aria-labelledby="pmos-evidence-title">
                        <h2 id="pmos-evidence-title">How to use the evidence</h2>
                        <p>The international guideline published in 2023 remains the foundation for this guide; Monash now uses the PMOS name adopted in 2026. Some source titles still use PCOS.</p>
                        <p>General vitamin advice, correcting a deficiency and treating PMOS are different claims. A promising blood-test change alone is not a guarantee that a product improves how you feel or your chances of pregnancy. Consider likely benefit, uncertainty, safety and cost with your care team.</p>
                        <p>Meal combinations and planning tips here are practical suggestions, rather than individually tested PMOS treatments.</p>
                    </section>
                    <section aria-labelledby="pmos-sources-title">
                        <h2 id="pmos-sources-title">What recent research adds</h2>
                        <div className="pmos-guide-research">
                            <article className="pmos-guide-card">
                                <h3>Inositol: promising findings still need better evidence</h3>
                                <p>A 2024 review covering 30 trials and 2,230 participants found the evidence limited and inconclusive. Study quality and differences between preparations make confident recommendations difficult.</p>
                                <SourceLinks ids={['inositolReview']} />
                            </article>
                            <article className="pmos-guide-card">
                                <h3>Pregnancy outcomes need their own evidence</h3>
                                <p>A 2025 placebo-controlled trial in 464 pregnant participants with PCOS did not show a significant reduction in the combined outcome of gestational diabetes, pre-eclampsia or preterm birth with myo-inositol. This trial addresses pregnancy complications, rather than every possible use of inositol.</p>
                                <SourceLinks ids={['pregnancyTrial']} />
                            </article>
                            <article className="pmos-guide-card">
                                <h3>A positive pregnancy test is not the same as a live birth</h3>
                                <p>The Cochrane fertility review remains uncertain whether inositol helps people with PCOS have a baby. Some IVF studies suggest more pregnancies confirmed by ultrasound, but this does not establish more live births or clear safety benefits.</p>
                                <SourceLinks ids={['fertilityReview']} />
                            </article>
                        </div>
                    </section>
                    <section aria-labelledby="pmos-source-links-title">
                        <h2 id="pmos-source-links-title">Read the original guidance and research</h2>
                        <ul className="pmos-guide-source-list">
                            {Object.entries(sources).map(([id, source]) => <li key={id}><a href={source.href} target="_blank" rel="noopener noreferrer" aria-label={`${source.title} (opens in a new tab)`}>{source.title}</a></li>)}
                        </ul>
                    </section>
                </Tab>
            </Tabs>
            <footer className="pmos-guide-reviewed">
                Sources checked 21 December 2026. Recommendations can change; use the linked guidance and your own care team for decisions about treatment or supplements.
            </footer>
        </section>
    );
}

export default PMOSReferenceGuide;
