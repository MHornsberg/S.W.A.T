/** Fiktive, deterministiske dialogudfald. Ingen virkelige procedurer. */
import { CAREER_POINTS } from './career.js';
import { BANK_DEMANDS, SUSPECT_LINES, officerLine, suspectLine } from './scenarios/bank-hostages/dialogue.js';

export const BANK_BALANCE = Object.freeze({ meaningfulProgress: 35, failuresToCritical: 2 });

export function initBankNegotiation(sim, seed = null) {
    sim.negotiationState = 'calm';
    sim.failedNegotiationsInRow = 0;
    sim.threatenedHostageId = null;
    sim.criticalRound = null;
    sim.threatEpisode = 0;
    sim.lastResponseRound = -1;
    sim.lastResolvedNegotiationId = null;
    sim.dialogueScore = 0;
    sim.dialogueHistory = [];
    sim.dialogueOffers = new Map();
    sim.dialogueRandomState = (seed ?? Math.floor(Math.random() * 0x100000000)) >>> 0;
    sim.bankDemand = BANK_DEMANDS[Math.floor(dialogueRandom(sim) * BANK_DEMANDS.length)];
    sim.bankTrust = new Map();

    // Samme krav i intro, forhandlingsvindue og alle efterfølgende runder.
    const demandVoice = suspectLine(sim.bankDemand.opening);
    const step = sim.opening.find(item => item.phase === 'bank-demand');
    if (step) {
        step.text = demandVoice.text;
        step.voice = demandVoice;
    }
}

function notice(sim, title, detail) {
    sim.eventNotice = { title, detail, round: sim.round ?? 0 };
    if (sim.eventHistory) sim.eventHistory.push({ ...sim.eventNotice });
    sim.report(detail);
}

function clearThreat(sim) {
    for (const civilian of sim.civilians) civilian.atRisk = false;
    sim.threatenedHostageId = null;
    sim.criticalRound = null;
}

export function refreshThreat(sim) {
    if (!sim.mission.hostageScene || sim.threatenedHostageId === null) return;
    const hostage = sim.civilians.find(c => c.id === sim.threatenedHostageId);
    if (hostage && sim.hostageStatus(hostage) === 'held') return;
    clearThreat(sim);
    if (sim.negotiationState === 'critical') {
        sim.negotiationState = 'irritated';
        sim.failedNegotiationsInRow = 0;
        notice(sim, 'Threat resolved', 'Command, the threatened civilian is no longer held.');
    }
}

/** Forhandlingen kan forbedres uden at udløse automatisk overgivelse. */
export function deescalate(sim, message) {
    if (!sim.mission.hostageScene || sim.result) return false;
    const before = sim.negotiationState;
    sim.failedNegotiationsInRow = 0;
    sim.negotiationState = before === 'critical' ? 'irritated' : 'calm';
    clearThreat(sim);
    if (before !== 'calm') notice(sim, 'Negotiation improving', message);
    return true;
}

export function handleDialogueResult(sim, enemy, progress, actionId, interactive = false) {
    if (!sim.mission.hostageScene || sim.result || sim.lastResolvedNegotiationId === actionId) return;
    sim.lastResolvedNegotiationId = actionId;
    const threshold = interactive ? 20 : BANK_BALANCE.meaningfulProgress;
    if (enemy.state === 'surrendered' || progress >= threshold) {
        deescalate(sim, 'Command, dialogue is making progress. Continue resolving the crisis.');
        return;
    }
    // Et rimeligt, men utilstrækkeligt svar giver en samtale videre,
    // uden automatisk at tælle som en mislykket forhandling.
    if (interactive && progress >= 10) return;

    sim.failedNegotiationsInRow++;
    const held = sim.civilians.filter(c => sim.hostageStatus(c) === 'held');
    if (sim.failedNegotiationsInRow < BANK_BALANCE.failuresToCritical) {
        sim.negotiationState = 'irritated';
        notice(sim, 'Negotiation: Irritated', held.length ? 'Suspect: “Enough! Meet our demands, or a hostage dies.”' : 'Suspect refuses to cooperate.');
        return;
    }
    if (sim.negotiationState === 'critical') return;
    sim.negotiationState = 'critical';
    const hostage = held.find(c => c.guardId === enemy.id) || held[0];
    if (!hostage) {
        notice(sim, 'Negotiation: Critical', 'Dialogue remains unresolved. No civilians are still held.');
        return;
    }
    sim.criticalRound = sim.round ?? 0;
    sim.threatenedHostageId = hostage.id;
    hostage.atRisk = true;
    sim.threatEpisode++;
    sim.recordConsequence(`bank-risk-${sim.threatEpisode}`, 'Hostage placed at risk', CAREER_POINTS.risk);
    notice(sim, 'CRITICAL HOSTAGE THREAT', 'Command, a hostage is at risk. Resolve the threat during your next turn.');
}

/** En særskilt spillerbeslutning koster en hovedordre og kan nedtrappe truslen. */
export function respondToDemand(sim, officer) {
    if (!sim.mission.hostageScene || sim.result || !officer || officer.hp <= 0 || sim.negotiationState === 'calm') return false;
    const round = sim.round ?? 0;
    if (sim.lastResponseRound === round) return false;
    sim.lastResponseRound = round;
    return deescalate(sim, 'Command, a response has been accepted. The immediate threat has eased; no hostage has been evacuated.');
}

/** Konsekvensen vurderes kun efter en hel efterfølgende, bekræftet spiller-/modstanderrunde. */
export function evaluateCriticalThreat(sim) {
    if (!sim.mission.hostageScene || sim.result) return false;
    refreshThreat(sim);
    if (sim.negotiationState !== 'critical' || sim.criticalRound === null || sim.round <= sim.criticalRound) return false;
    const hostage = sim.civilians.find(c => c.id === sim.threatenedHostageId && sim.hostageStatus(c) === 'held');
    if (!hostage) return false;
    hostage.atRisk = false;
    clearThreat(sim);
    // Kun et spiludfald og en ikke-grafisk statusændring. Ingen automatisk død ved første trussel.
    return sim.loseCivilian(hostage, 'Hostage lost after the critical threat remained unresolved.');
}

/**
 * De fem dialoghandlinger vurderes efter det konkrete krav, tillid,
 * anspændthed og tidligere replikker. Tilfældighed justerer kun resultatet.
 * Alle værdier er fiktive spilbalanceværdier.
 */
const CHOICES = ['release', 'listen', 'safety', 'time', 'terms'];

const BASE_POINTS = {
    cash:    { release: 4, listen: 11, safety: 12, time: -3, terms: 18 },
    safety:  { release: 6, listen: 11, safety: 19, time: -3, terms: 13 },
    medical: { release: 3, listen: 18, safety: 14, time: -3, terms: 12 }
};

function dialogueRandom(sim) {
    sim.dialogueRandomState = (Math.imul(sim.dialogueRandomState, 1664525) + 1013904223) >>> 0;
    return sim.dialogueRandomState / 0x100000000;
}

function shuffle(sim, values) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(dialogueRandom(sim) * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function contactHistory(sim, contact) {
    return sim.dialogueHistory.filter(item => item.contactId === contact.id);
}

function choiceScore(sim, contact, id, history) {
    const trust = sim.bankTrust.get(contact.id) || 0;
    const previous = history.at(-1);
    let points = BASE_POINTS[sim.bankDemand.id][id];

    // Samtalen udvikler sig: anerkendelse kan åbne muligheden for en frigivelse.
    if (id === 'release' && trust >= 12) points += 11;
    if (id === 'release' && trust >= 26) points += 3;
    if (id === 'release' && !sim.civilians.some(c =>
        c.guardId === contact.id && sim.hostageStatus(c) === 'held')) points -= 8;

    if (sim.negotiationState !== 'calm') {
        if (id === 'safety') points += 5;
        if (id === 'listen') points += 4;
        if (id === 'terms') points += 2;
        if (id === 'release' && trust < 12) points -= 6;
        if (id === 'time') points -= 3;
    }

    // Gentagelser fører ikke til samme gode udfald runde efter runde.
    const recent = history.slice(-3).filter(item => item.optionId === id).length;
    points -= recent * 5;
    if (previous?.optionId === id) points -= 5;

    if (id === 'time' && previous?.points < 0 && sim.negotiationState !== 'calm') {
        points += 8;
    }

    // Lille variation – ordene er vigtigere end et tilfældigt pointlotteri.
    points += Math.floor(dialogueRandom(sim) * 7) - 3;
    return clamp(points, -12, 20);
}

/** Fast tilbud pr. kontakt og runde. Genåbning ændrer ikke point eller ordlyd. */
export function bankDialogueOffer(sim, contact) {
    if (!sim.mission.hostageScene || sim.result || contact?.state !== 'hostile') return null;
    const key = `${sim.round}:${contact.id}`;
    if (!sim.dialogueOffers.has(key)) {
        const history = contactHistory(sim, contact);
        const previous = history.at(-1);
        const stage = sim.negotiationState === 'critical' ? 'critical' : previous ? 'follow' : 'initial';
        const demandVoice = suspectLine(sim.bankDemand.opening);
        const promptVoices = previous?.replyVoices || [demandVoice];
        const usedScores = new Set();

        const options = shuffle(sim, CHOICES.map(id => {
            const lineId = id === 'terms' ? sim.bankDemand.answer : id;
            // Brug en endnu usagt kontekstpassende replik, før en replik gentages.
            const candidates = [...new Set([stage, 'follow', 'initial'])].map(s=>officerLine(lineId,s));
            const usage = voice => history.findLastIndex(item=>item.officerVoice.text===voice.text);
            const voice = candidates.sort((a,b)=>usage(a)-usage(b))[0];
            let points = choiceScore(sim, contact, id, history);
            while (usedScores.has(points)) points--;
            usedScores.add(points);
            return { id, text: voice.text, voice, points };
        }));

        sim.dialogueOffers.set(key, {
            key,
            contactId: contact.id,
            round: sim.round,
            demandId: sim.bankDemand.id,
            demandTitle: sim.bankDemand.title,
            demandText: demandVoice.text,
            prompt: promptVoices.map(line => line.text).join(' '),
            promptVoices,
            trust: sim.bankTrust.get(contact.id) || 0,
            options
        });
    }
    return sim.dialogueOffers.get(key);
}

/** Vælg først ubrugte indtalinger, derefter den mindst nyligt brugte replik. */
function variedReply(sim, contact, id) {
    const alternatives = [id, id+'2'].filter(key=>SUSPECT_LINES[key]).map(suspectLine);
    const history = contactHistory(sim,contact).flatMap(item=>item.replyVoices);
    const lastUse = line => history.findLastIndex(item=>item.text===line.text);
    return alternatives.sort((a,b)=>lastUse(a)-lastUse(b)||Number(!!b.audio)-Number(!!a.audio))[0];
}

/** Svar afhænger af spillerens konkrete valg og udviklingen i samtalen. */
function pickReply(sim, contact, option, points, trustBefore, previous) {
    if (contact.state === 'surrendered') return [variedReply(sim,contact,'surrender')];

    const held = sim.civilians.find(c => c.guardId === contact.id && sim.hostageStatus(c) === 'held');
    const good = points >= 10;
    let reply;

    if (previous?.optionId === option.id && points < 10) {
        reply = 'repeat';
    } else {
        switch (option.id) {
            case 'release':
                if (!held) {
                    reply = 'releaseNone';
                } else if (good && trustBefore >= 12) {
                    held.guardId = null;
                    refreshThreat(sim);
                    reply = 'releaseOne';
                } else {
                    reply = 'releaseNo';
                }
                break;
            case 'listen':
                // Et spørgsmål om krav skal faktisk besvares med kravet.
                reply = !previous ? sim.bankDemand.reminder : good ? 'listenYes' : 'listenNo';
                break;
            case 'safety':
                reply = good ? 'safetyYes' : 'safetyNo';
                break;
            case 'time':
                reply = good ? 'timeYes' : 'timeNo';
                break;
            case 'terms':
                reply = good ? 'termsYes' : !previous ? sim.bankDemand.reminder : 'termsNo';
                break;
            default:
                reply = 'termsNo';
        }
    }

    const voices = [variedReply(sim, contact, reply)];
    if (sim.negotiationState === 'critical' && previous?.state !== 'critical') voices.push(variedReply(sim,contact,'warning'));
    return voices;
}

/** Kun Execute Turn ændrer tillid, point, modstand og konsekvenser. */
export function executeBankDialogue(sim, contact, officer, optionId) {
    const offer = bankDialogueOffer(sim, contact);
    const option = offer?.options.find(item => item.id === optionId);
    if (!option || contact.lastDialogueWindow === sim.round) return null;

    const history = contactHistory(sim, contact);
    const previous = history.at(-1);
    const trustBefore = sim.bankTrust.get(contact.id) || 0;
    const bonus = officer.officer.skill === 1 && option.points > 0 ? 3 : 0;
    const points = option.points + bonus;
    const progress = Math.max(0, Math.round(points * 1.8));
    const noticeBefore = sim.eventNotice;

    if (!sim.persuade(contact, officer, progress, true)) return null;
    sim.dialogueScore += points;
    const trust = clamp(trustBefore + points, 0, 100);
    sim.bankTrust.set(contact.id, trust);

    const replyVoices = pickReply(sim, contact, option, points, trustBefore, previous);
    const reply = replyVoices.map(line => line.text).join(' ');
    const exchange = {
        round: sim.round,
        contactId: contact.id,
        demandId: sim.bankDemand.id,
        demandTitle: sim.bankDemand.title,
        officer: officer.officer.name,
        optionId: option.id,
        line: option.text,
        officerVoice: option.voice,
        reply,
        replyVoices,
        points,
        total: sim.dialogueScore,
        trust,
        resolve: contact.resolve,
        maxResolve: contact.maxResolve,
        state: sim.negotiationState,
        surrendered: contact.state === 'surrendered'
    };
    sim.dialogueHistory.push(exchange);

    if (sim.eventNotice === noticeBefore && sim.negotiationState !== 'critical') {
        sim.eventNotice = { title: 'Bank dialogue', detail: reply, round: sim.round };
        sim.eventHistory.push({ ...sim.eventNotice });
        sim.report(reply);
    }
    return exchange;
}
