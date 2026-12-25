/** Fiktive, deterministiske dialogudfald. Ingen virkelige procedurer. */
import { CAREER_POINTS } from './career.js';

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

export function handleDialogueResult(sim, enemy, progress, actionId) {
    if (!sim.mission.hostageScene || sim.result || sim.lastResolvedNegotiationId === actionId) return;
    sim.lastResolvedNegotiationId = actionId;
    if (enemy.state === 'surrendered' || progress >= BANK_BALANCE.meaningfulProgress) {
        deescalate(sim, 'Command, dialogue is making progress. Continue resolving the crisis.');
        return;
    }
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

/** Fiktive svar og replikker; kvaliteten trækkes på ny for hver dialogrunde. */
const DIALOGUE_LINES = Object.freeze([
    { id: 'release', text: 'Release the hostages, then we can negotiate.', follow: 'Show us that you are willing to cooperate. Release one person.', critical: 'No one else needs to get hurt. Let one person go.', refusal: 'No. No hostages. Give us what we demand, and maybe we will release someone.' },
    { id: 'listen', text: 'Tell me what you need. I am listening.', follow: 'I heard what you said. What is keeping us from reaching an agreement?', critical: 'I hear your frustration. Tell me what you want to say.', refusal: 'We have told you what we want. You are not listening.' },
    { id: 'safety', text: 'We want everyone to be safe. Can we agree on that?', follow: 'There are people waiting for news. Can you tell us they are unharmed?', critical: 'Please keep the people inside safe while we talk.', refusal: 'Do not tell us what to do. We are not agreeing to anything yet.' },
    { id: 'time', text: 'Let us keep talking before anyone makes another decision.', follow: 'We are still here. Let us continue this conversation.', critical: 'Wait. Do not end this conversation. We can still talk.', refusal: 'We are tired of waiting. We need an answer now.' },
    { id: 'terms', text: 'There is no agreement yet. We can discuss your demands.', follow: 'We have not reached an agreement. What can we discuss next?', critical: 'We have not agreed to your demands, but the conversation is not over.', refusal: 'Then there is nothing to discuss until you take our demands seriously.' }
]);

// En separat tilfældighedskilde holder kampens eksisterende tilfældighed uændret.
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

/** Tilbuddet er fast for kontakten i denne runde, også ved genåbning af menuen. */
export function bankDialogueOffer(sim, contact) {
    if (!sim.mission.hostageScene || sim.result || contact?.state !== 'hostile') return null;
    const key = `${sim.round}:${contact.id}`;
    if (!sim.dialogueOffers.has(key)) {
        const scores = shuffle(sim, [-5, 3, 10, 15, 20]);
        const previous = [...sim.dialogueHistory].reverse().find(item => item.contactId === contact.id);
        const options = shuffle(sim, DIALOGUE_LINES.map((line, i) => ({
            id: line.id,
            text: sim.negotiationState === 'critical' ? line.critical : previous ? line.follow : line.text,
            refusal: line.refusal,
            points: scores[i] + Math.floor(dialogueRandom(sim) * 3) - 1
        })));
        sim.dialogueOffers.set(key, {
            key, contactId: contact.id, round: sim.round,
            prompt: previous?.reply || 'We are not releasing anyone until you listen to our demands.',
            options
        });
    }
    return sim.dialogueOffers.get(key);
}

/** Én valgt replik bliver afregnet ved Execute Turn, ikke mens menuen læses. */
export function executeBankDialogue(sim, contact, officer, optionId) {
    const offer = bankDialogueOffer(sim, contact);
    const option = offer?.options.find(item => item.id === optionId);
    if (!option || contact.lastDialogueWindow === sim.round) return null;
    const points = option.points + (officer.officer.skill === 1 ? 3 : 0);
    const progress = Math.max(0, points * 2);
    const before = contact.resolve;
    const noticeBefore = sim.eventNotice;
    if (!sim.persuade(contact, officer, progress, true)) return null;
    sim.dialogueScore += points;
    let reply;
    if (contact.state === 'surrendered') {
        reply = 'All right. I surrender. I will not hold anyone any longer.';
    } else if (sim.negotiationState === 'critical') {
        reply = option.refusal + ' We are losing patience. A hostage is at risk.';
    } else if (contact.resolve === before || points < 8) {
        reply = option.refusal;
    } else if (points >= 18) {
        const held = sim.civilians.find(c => c.guardId === contact.id && sim.hostageStatus(c) === 'held');
        if (held && points >= 20 && dialogueRandom(sim) < .25) {
            held.guardId = null;
            refreshThreat(sim);
            reply = 'We will release one person. We are not surrendering yet.';
        } else {
            reply = 'We are listening. We may be willing to release someone, but we are not surrendering yet.';
        }
    } else {
        reply = 'Maybe. Keep talking. We need a better answer before we agree.';
    }
    const exchange = {
        round: sim.round, contactId: contact.id, officer: officer.officer.name,
        line: option.text, reply, points, total: sim.dialogueScore,
        resolve: contact.resolve, maxResolve: contact.maxResolve,
        state: sim.negotiationState, surrendered: contact.state === 'surrendered'
    };
    sim.dialogueHistory.push(exchange);
    if (sim.eventNotice === noticeBefore && sim.negotiationState !== 'critical') {
        sim.eventNotice = { title: 'Bank dialogue', detail: reply, round: sim.round };
        sim.eventHistory.push({...sim.eventNotice});
        sim.report(reply);
    }
    return exchange;
}
