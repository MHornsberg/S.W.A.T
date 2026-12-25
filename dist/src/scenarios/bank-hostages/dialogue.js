/**
 * ASHPORT CENTRAL BANK – REDIGER DIALOGEN HER.
 *
 * text: Den engelske replik, som spilleren læser.
 * audio: MP3-fil i dist/assets/voices/bank/.
 * recordedText: Ordene i optagelsen. Ret kun denne, når MP3-filen
 *               faktisk er indspillet med den nye tekst.
 *
 * Ændret text med gammel recordedText vises som undertekst, men
 * spillet afspiller ikke en forkert eller syntetisk robotstemme.
 * Spillets regler, score og konsekvenser ligger i bank-negotiation.js.
 */

// Eksisterende indtalte betjentreplikker. Tilpas text og audio her.
export const OFFICER_LINES = {
    release: {
        initial: {
            text: "Release the hostages, then we can negotiate.",
            audio: "officer-01.mp3",
            recordedText: "Release the hostages, then we can negotiate."
        },
        follow: {
            text: "Show us that you are willing to cooperate. Release one person.",
            audio: "officer-02.mp3",
            recordedText: "Show us that you are willing to cooperate. Release one person."
        },
        critical: {
            text: "No one else needs to get hurt. Let one person go.",
            audio: "officer-03.mp3",
            recordedText: "No one else needs to get hurt. Let one person go."
        }
    },
    listen: {
        initial: {
            text: "Tell me what you need. I am listening.",
            audio: "officer-04.mp3",
            recordedText: "Tell me what you need. I am listening."
        },
        follow: {
            text: "I heard what you said. What is keeping us from reaching an agreement?",
            audio: "officer-05.mp3",
            recordedText: "I heard what you said. What is keeping us from reaching an agreement?"
        },
        critical: {
            text: "I hear your frustration. Tell me what you want to say.",
            audio: "officer-06.mp3",
            recordedText: "I hear your frustration. Tell me what you want to say."
        }
    },
    safety: {
        initial: {
            text: "We want everyone to be safe. Can we agree on that?",
            audio: "officer-07.mp3",
            recordedText: "We want everyone to be safe. Can we agree on that?"
        },
        follow: {
            text: "There are people waiting for news. Can you tell us they are unharmed?",
            audio: "officer-08.mp3",
            recordedText: "There are people waiting for news. Can you tell us they are unharmed?"
        },
        critical: {
            text: "Please keep the people inside safe while we talk.",
            audio: "officer-09.mp3",
            recordedText: "Please keep the people inside safe while we talk."
        }
    },
    time: {
        initial: {
            text: "Let us keep talking before anyone makes another decision.",
            audio: "officer-10.mp3",
            recordedText: "Let us keep talking before anyone makes another decision."
        },
        follow: {
            text: "We are still here. Let us continue this conversation.",
            audio: "officer-11.mp3",
            recordedText: "We are still here. Let us continue this conversation."
        },
        critical: {
            text: "Wait. Do not end this conversation. We can still talk.",
            audio: "officer-12.mp3",
            recordedText: "Wait. Do not end this conversation. We can still talk."
        }
    },
    terms: {
        initial: {
            text: "There is no agreement yet. We can discuss your demands.",
            audio: "officer-13.mp3",
            recordedText: "There is no agreement yet. We can discuss your demands."
        },
        follow: {
            text: "We have not reached an agreement. What can we discuss next?",
            audio: "officer-14.mp3",
            recordedText: "We have not reached an agreement. What can we discuss next?"
        },
        critical: {
            text: "We have not agreed to your demands, but the conversation is not over.",
            audio: "officer-15.mp3",
            recordedText: "We have not agreed to your demands, but the conversation is not over."
        }
    }
};

// Bankrøvernes åbning, krav og mulige reaktioner på konkrete valg.
// Hvert navn bruges af dialogmotoren. Behold navnene ved tekstændringer.
// Redigér tekst her. En ny tekst kræver en tilsvarende ny indtaling.
// audio: null betyder bevidst tekst uden syntetisk reserve-stemme.
export const SUSPECT_LINES = {
    order: {
        text: "Everybody down! Arms out to your sides! Stay down!",
        audio: "male-suspect-order.mp3",
        recordedText: "Everybody down! Arms out to your sides! Stay down!"
    },
    demandCash: {
        text: "We want the money. And we want to come out of this alive.",
        audio: "male-suspect-demand-cash.mp3",
        recordedText: "We want the money. And we want to come out of this alive."
    },
    demandSafety: {
        text: "We want to know nobody else will get hurt. Then we can talk about the hostages.",
        audio: "male-suspect-demand-safety.mp3",
        recordedText: "We want to know nobody else will get hurt. Then we can talk about the hostages."
    },
    demandMedical: {
        text: "One of us is hurt. We need medical help. That's what we need first.",
        audio: "male-suspect-demand-medical.mp3",
        recordedText: "One of us is hurt. We need medical help. That's what we need first."
    },
    cashAgain: {
        text: "You heard me. We want the money. I'm not agreeing to anything else yet.",
        audio: "male-suspect-cash-again.mp3",
        recordedText: "You heard me. We want the money. I'm not agreeing to anything else yet."
    },
    safetyAgain: {
        text: "I need to know we can all come out safely. That's what matters now.",
        audio: "male-suspect-safety-again.mp3",
        recordedText: "I need to know we can all come out safely. That's what matters now."
    },
    medicalAgain: {
        text: "We need help for the injured person. Can you do something about that?",
        audio: "male-suspect-medical-again.mp3",
        recordedText: "We need help for the injured person. Can you do something about that?"
    },
    releaseNo: {
        text: "No. Not yet. You haven't answered our demands.",
        audio: "male-suspect-release-no.mp3",
        recordedText: "No. Not yet. You haven't answered our demands."
    },
    releaseOne: {
        text: "All right. One person can go. The rest stay here for now.",
        audio: "male-suspect-release-one.mp3",
        recordedText: "All right. One person can go. The rest stay here for now."
    },
    releaseNone: {
        text: "There's nobody left for me to release. We need to finish talking.",
        audio: "male-suspect-release-none.mp3",
        recordedText: "There's nobody left for me to release. We need to finish talking."
    },
    listenYes: {
        text: "Okay. At least you're listening. Let's talk.",
        audio: "male-suspect-listen-yes.mp3",
        recordedText: "Okay. At least you're listening. Let's talk."
    },
    listenNo: {
        text: "I already told you what we want. Stop asking the same question.",
        audio: "male-suspect-listen-no.mp3",
        recordedText: "I already told you what we want. Stop asking the same question."
    },
    safetyYes: {
        text: "Nobody else needs to get hurt. I'll hear you out.",
        audio: null,
        recordedText: null
    },
    safetyNo: {
        text: "Words aren't enough. I don't trust you yet.",
        audio: null,
        recordedText: null
    },
    timeYes: {
        text: "All right. We'll keep talking, but we need to see progress.",
        audio: null,
        recordedText: null
    },
    timeNo: {
        text: "You're stalling. We're running out of patience.",
        audio: null,
        recordedText: null
    },
    termsYes: {
        text: "That's a start. I'm willing to discuss what happens next.",
        audio: null,
        recordedText: null
    },
    termsNo: {
        text: "No deal. I want a real answer, not another promise.",
        audio: null,
        recordedText: null
    },
    warning: {
        text: "Enough! Take us seriously. Someone is going to get hurt.",
        audio: null,
        recordedText: null
    },
    surrender: {
        text: "Okay. It's over. I'm surrendering.",
        audio: null,
        recordedText: null
    },
    repeat: {
        text: "You keep saying the same thing. Give me a different answer.",
        audio: null,
        recordedText: null
    },
    releaseNo2: {
        text: "Not yet. We have to know where this conversation is going.",
        audio: null,
        recordedText: null
    },
    releaseOne2: {
        text: "I'm letting another person go. We still need to talk.",
        audio: null,
        recordedText: null
    },
    releaseNone2: {
        text: "I've released everyone I was holding. What happens now?",
        audio: "male-suspect-release-none-2.mp3",
        recordedText: "I've released everyone I was holding. What happens now?"
    },
    listenYes2: {
        text: "I can hear you're trying. Give me a moment.",
        audio: "male-suspect-listen-yes-2.mp3",
        recordedText: "I can hear you're trying. Give me a moment."
    },
    listenNo2: {
        text: "You're asking me again, but I need you to answer.",
        audio: "male-suspect-listen-no-2.mp3",
        recordedText: "You're asking me again, but I need you to answer."
    },
    safetyYes2: {
        text: "All right. I want a peaceful ending too.",
        audio: "male-suspect-safety-yes-2.mp3",
        recordedText: "All right. I want a peaceful ending too."
    },
    safetyNo2: {
        text: "I need more than assurances before I agree.",
        audio: "male-suspect-safety-no-2.mp3",
        recordedText: "I need more than assurances before I agree."
    },
    timeYes2: {
        text: "We can take a moment, but let's make some progress.",
        audio: "male-suspect-time-yes-2.mp3",
        recordedText: "We can take a moment, but let's make some progress."
    },
    timeNo2: {
        text: "We've been talking long enough. What is your answer?",
        audio: "male-suspect-time-no-2.mp3",
        recordedText: "We've been talking long enough. What is your answer?"
    },
    termsYes2: {
        text: "Okay, we're closer to an agreement. Keep going.",
        audio: "male-suspect-terms-yes-2.mp3",
        recordedText: "Okay, we're closer to an agreement. Keep going."
    },
    termsNo2: {
        text: "That doesn't answer my question. Tell me what you can actually do.",
        audio: "male-suspect-terms-no-2.mp3",
        recordedText: "That doesn't answer my question. Tell me what you can actually do."
    },
    warning2: {
        text: "I'm losing patience here. We need an answer now.",
        audio: "male-suspect-warning-2.mp3",
        recordedText: "I'm losing patience here. We need an answer now."
    },
    repeat2: {
        text: "I heard that already. Let's talk about something new.",
        audio: "male-suspect-repeat-2.mp3",
        recordedText: "I heard that already. Let's talk about something new."
    },
};

// Mulige hovedkrav. Et krav vælges ved missionsstart og huskes gennem missionen.
export const BANK_DEMANDS = [
    { id: "cash", title: "Money and safety", opening: "demandCash", reminder: "cashAgain", answer: "terms" },
    { id: "safety", title: "A peaceful outcome", opening: "demandSafety", reminder: "safetyAgain", answer: "terms" },
    { id: "medical", title: "Medical help", opening: "demandMedical", reminder: "medicalAgain", answer: "terms" }
];

export function suspectLine(id) {
    return { speaker: "suspect", requireRecorded: true, ...SUSPECT_LINES[id] };
}

export function officerLine(id, stage = "initial") {
    const line = OFFICER_LINES[id];
    return { speaker: "officer", requireRecorded: true, ...(line[stage] || line) };
}
