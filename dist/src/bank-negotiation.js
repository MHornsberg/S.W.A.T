/** Fiktive, deterministiske dialogudfald. Ingen virkelige procedurer. */
import { CAREER_POINTS } from './career.js';

export const BANK_BALANCE = Object.freeze({ meaningfulProgress: 35, failuresToCritical: 2 });

export function initBankNegotiation(sim) {
    sim.negotiationState = 'calm';
    sim.failedNegotiationsInRow = 0;
    sim.threatenedHostageId = null;
    sim.criticalRound = null;
    sim.threatEpisode = 0;
    sim.lastResponseRound = -1;
    sim.lastResolvedNegotiationId = null;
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
