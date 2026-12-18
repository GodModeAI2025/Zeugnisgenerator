"""Editorial processing of the pinned ESCO v1.2.1 subset. See THIRD_PARTY_NOTICES.md.

This service uses the ESCO classification of the European Commission.
Use the paired labels for search. Only the displayed, adapted wording is inserted.
"""

import re

# These refer to personal characteristics, self-assessments, second-person instructions,
# pure noun labels, or general attitudes. They do not establish that work was performed.
EXCLUDE_START = re.compile(
    r"^(?:be |have |own |tolerate |cope |understand |show (?!sample)|"
    r"demonstrate (?!functionality|use |games$|products|emergency)|exude |"
    r"act (?:discreetly|reliably|with)|practice (?:humour|vigilance)|"
    r"work independently|adapt to |exercise (?:patience|neutrality)|"
    r"accept (?:own|feedback)|keep up[- ]|keep updated |"
    r"follow ethical code of conduct|assess your |evaluate own |analyse own )"
)
EXCLUDE_EXACT = {
    "automotive engineering", "metal polishing machine parts", "types of tile",
    "commission evaluation", "advice on security risk management",
    "non vessel operating common carrier regulations", "design process", "rust proofing spray gun parts", "react calmly in stressful situations",
    "manage stress in the work place", "handle tasks independently", "adopt a relaxed posture",
    "work in an organised manner", "perform manual work autonomously",
    "maintain personal development in psychotherapy", "exercise stewardship", "work ergonomically",
    "work with respect for own safety", "maintain professional boundaries in social work",
}


def eligible(text):
    return not (EXCLUDE_START.match(text) or text in EXCLUDE_EXACT or re.search(r"\byour(?:self)?\b", text))


# A few specific source labels need more than a change in verb form.
ENGLISH = {
    "accurately estimate work hours": "Estimating working hours accurately",
    "advice food processing professionals": "Advising food processing professionals",
    "browse, search and filter data, information and digital content":
        "Browsing, searching and filtering data, information and digital content",
    "clinical decision-making at advanced practice": "Making clinical decisions in advanced practice",
    "covert slivers into thread": "Converting slivers into thread",
    "creatively use digital technologies": "Using digital technologies creatively",
    "critically reflect on artistic production processes": "Reflecting critically on artistic production processes",
    "evaluation in specialised nursing care": "Evaluating specialist nursing care",
    "follow-up actions resulting from railway facilities inspections":
        "Following up on actions arising from railway facility inspections",
    "follow-up after patients' surgery": "Providing follow-up care after surgery",
    "follow-up lab results": "Following up on laboratory results",
    "follow-up on healthcare users' treatment": "Following up on patients’ treatment",
    "follow-up patients with heart attack": "Providing follow-up care after a heart attack",
    "food plant design": "Designing food processing plants",
    "handling chemical products for soil and plants": "Handling chemical products for soil and plants",
    "handover the food preparation area": "Handing over the food preparation area",
    "handover the service area": "Handing over the service area",
    "identity aquaculture species": "Identifying aquaculture species",
    "integrate and re-elaborate digital content": "Integrating and revising digital content",
    "managing a business with great care": "Managing a business",
    "manoeuvere and load small vessel": "Manoeuvring and loading small vessels",
    "manufacturing of confectionery": "Manufacturing confectionery",
    "pallets loading": "Loading pallets",
    "peform small vessel administrative duties": "Performing administrative duties for small vessels",
    "personnel planning in emergency response": "Planning staffing for emergency response",
    "provide cost benefit analysis reports": "Providing cost-benefit analysis reports",
    "safely detonate explosives": "Carrying out controlled detonations",
    "safely handle metal wire under tension": "Handling metal wire under tension safely",
    "safely instruct about fitness": "Providing instruction on safe fitness exercises",
    "schedule and dispatch drivers": "Scheduling and dispatching drivers",
    "set-up drum for rubber": "Setting up a rubber press drum",
    "set-up weft knitting machines": "Setting up weft knitting machines",
    "setup the bar area": "Setting up the bar area",
    "take and analyse blood pressure": "Measuring and analysing blood pressure",
    "technically design a sound system": "Producing technical designs for sound systems",
    "vegetation control": "Controlling roadside vegetation",
    "dispatch order processing": "Processing dispatch orders",
}
GERMAN = {
    "Pumpvorrichtungen für Einlagerungszwecke": "Produkte zur Einlagerung pumpen",
    "Schlachttieruntersuchung vor der Schlachtung": "Schlachttieruntersuchungen durchführen",
    "Ergebnisberichte von Pferdewetten analysiere": "Ergebnisberichte von Pferdewetten analysieren",
    "Fragebögen zu Gestaltung und Konstruktion": "Fragebögen entwerfen",
    "ein Unternehmen mit großer Sorgfalt führen": "Ein Unternehmen führen",
    "den Einsatz von Fahrern und Fahrerinnen planen": "Fahrpersonal einteilen und disponieren",
    "Aufbau eines Netzwerks von Anbietern im Tourismusbereich": "Ein Netzwerk von Anbietern im Tourismus aufbauen",
}

# British spelling, including the stressed final consonant and common exceptions.
DOUBLE = frozenset("""
    admit ban char clip confer control counsel cut de-rig debug degum dig drip fit label level
    log map model output patrol pin plan plot preset program put refer rig run scan set signal
    skin snap split spot stir stop strip stun submit swim tip transfer trap trim wrap
""".split())
FORMS = {
    "tie": "tying", "cue": "cueing", "dye": "dyeing", "practice": "practising",
    "maneuver": "manoeuvring", "organize": "organising", "customize": "customising",
    "minimize": "minimising", "recognize": "recognising", "license": "licensing",
}


def gerund(first):
    verb = first.lower()
    if verb in FORMS:
        return FORMS[verb]
    if verb in DOUBLE:
        return verb + verb[-1] + "ing"
    if verb.endswith("e") and not verb.endswith("ee"):
        return verb[:-1] + "ing"
    return verb + "ing"


def capitalise(text):
    return text[0].upper() + text[1:]


def duty_pair(de, en):
    first, space, rest = en.partition(" ")
    english = ENGLISH.get(en, capitalise(gerund(first) + space + rest))
    german = {
        "interpret circuit diagrams": "Schaltpläne auswerten",
        "interpret electrical diagrams": "Elektroschaltpläne lesen",
        "handle waste rock": "Nicht verwertbares Gestein handhaben",
        "build predictive models": "Prognosemodelle erstellen",
        "take and analyse blood pressure": "Blutdruck messen und auswerten",
    }.get(en, GERMAN.get(de, de))
    return {"de": capitalise(german), "en": english}
