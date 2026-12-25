/** Fælles karrierepoint. Uafhængig af kampagnens kapitler, XP og scenarierekorder. */
export const LEVEL_THRESHOLDS = Object.freeze([0, 1000, 2500, 4500, 7000]);
export const CAREER_POINTS = Object.freeze({ maxWin: 100, risk: -25, lost: -150, failure: -75, retry: -25 });

export function levelForScore(score) {
    return Math.max(1, LEVEL_THRESHOLDS.filter(threshold => score >= threshold).length);
}

export function careerKey(mode, missionId, difficulty) {
    return `${mode}:${missionId}:${difficulty}`;
}

const int = (value, fallback = 0) => Number.isSafeInteger(value) ? value : fallback;
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};

export class CareerProfile {
    static key = 'tactical-command-career-v1';

    constructor(data = {}) {
        this.levelScore = int(data.levelScore);
        this.careerLevel = Math.min(LEVEL_THRESHOLDS.length, Math.max(levelForScore(this.levelScore), int(data.careerLevel, 1)));
        this.sequence = Math.max(0, int(data.sequence));
        this.qualifications = object(data.qualifications);
        this.pendingRetries = object(data.pendingRetries);
        this.active = data.active?.id && data.active?.key && Array.isArray(data.active.entries) ? data.active : null;
        this.lastResult = data.lastResult?.id ? data.lastResult : null;
    }

    static load(storage = globalThis.localStorage) {
        try {
            return new CareerProfile(JSON.parse(storage.getItem(this.key) || '{}'));
        } catch {
            return new CareerProfile();
        }
    }

    save(storage = globalThis.localStorage) {
        try {
            storage.setItem(CareerProfile.key, JSON.stringify(this));
            return true;
        } catch {
            return false;
        }
    }

    get nextThreshold() {
        return LEVEL_THRESHOLDS[this.careerLevel] ?? null;
    }

    get retryCost() {
        return CAREER_POINTS.retry;
    }

    pending(key) {
        return this.pendingRetries[key] || null;
    }

    /** Genstart kræver bekræftelse; et allerede betalt forsøg kan ikke opkræves igen. */
    begin(key, confirmedRetry = false) {
        if (this.active) return null;
        const pending = this.pending(key);
        if (pending && !confirmedRetry) return null;
        const beforeRetry = this.levelScore;
        if (pending) {
            this.levelScore += CAREER_POINTS.retry;
            delete this.pendingRetries[key];
        }
        this.active = {
            id: `attempt-${++this.sequence}`,
            key,
            started: false,
            before: this.levelScore,
            retryPaid: this.levelScore - beforeRetry,
            entries: []
        };
        return this.active;
    }

    start(id) {
        if (this.active?.id !== id) return false;
        this.active.started = true;
        return true;
    }

    /** Hver verificeret, negativ hændelse gemmes før næste runde. */
    record(id, event) {
        const attempt = this.active;
        if (!attempt || attempt.id !== id || !attempt.started || !event?.id || !Number.isSafeInteger(event.amount) || event.amount >= 0) return false;
        if (attempt.entries.some(entry => entry.id === event.id)) return false;
        attempt.entries.push({ id: String(event.id), reason: String(event.reason), amount: event.amount });
        return true;
    }

    get projectedScore() {
        return this.levelScore + (this.active?.entries.reduce((sum, entry) => sum + entry.amount, 0) || 0);
    }

    /** Maks. 100 ved en første kvalificeret sejr; én lille belønning ved forbedret rekord. */
    reward(key, quality) {
        const score = Math.max(0, Math.min(CAREER_POINTS.maxWin, Math.round(Number(quality) || 0)));
        const previous = this.qualifications[key];
        if (!previous) {
            this.qualifications[key] = { best: score, improvementPaid: false };
            return score;
        }
        if (score <= previous.best) return 0;
        const improvement = Math.min(20, score - previous.best);
        previous.best = score;
        if (previous.improvementPaid) return 0;
        previous.improvementPaid = true;
        return improvement;
    }

    finish(id, outcome, { quality = 0, assisted = false, reason = '' } = {}) {
        if (this.lastResult?.id === id) return this.lastResult;
        const attempt = this.active;
        if (!attempt || attempt.id !== id || !attempt.started || !['success', 'failure'].includes(outcome)) return null;
        const entries = [...attempt.entries];
        if (outcome === 'failure') {
            entries.push({ id: 'terminal-failure', reason: 'Mission failure', amount: CAREER_POINTS.failure });
            this.pendingRetries[attempt.key] = { id, reason };
        } else if (!assisted) {
            const reward = this.reward(attempt.key, quality);
            entries.push({ id: 'qualified-win', reason: 'Qualified mission reward', amount: reward });
        }
        const previousLevel = this.careerLevel;
        const change = entries.reduce((sum, entry) => sum + entry.amount, 0);
        this.levelScore += change;
        this.careerLevel = Math.max(this.careerLevel, levelForScore(this.levelScore));
        const result = {
            id, key: attempt.key, outcome, reason, before: attempt.before, entries,
            change, score: this.levelScore, previousLevel, careerLevel: this.careerLevel,
            retryCost: outcome === 'failure' ? CAREER_POINTS.retry : 0
        };
        this.lastResult = result;
        this.active = null;
        return result;
    }

    /** Ingen skjult nulstilling ved reload: et aktivt afbrudt forsøg afsluttes som tabt. */
    interrupt(reason = 'Active mission interrupted') {
        if (!this.active) return null;
        if (!this.active.started) {
            this.active = null;
            return null;
        }
        return this.finish(this.active.id, 'failure', { reason });
    }
}
