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
export const SUSPECT_LINES = {
    order: {
        text: "Everybody down! Arms out to your sides! Stay down!",
        audio: "suspect-order.mp3",
        recordedText: "Everybody down! Arms out to your sides! Stay down!"
    },
    demandCash: {
        text: "We want the money. And we want to come out of this alive.",
        audio: "suspect-demand-cash.mp3",
        recordedText: "We want the money. And we want to come out of this alive."
    },
    demandSafety: {
        text: "We want to know nobody else will get hurt. Then we can talk about the hostages.",
        audio: "suspect-demand-safety.mp3",
        recordedText: "We want to know nobody else will get hurt. Then we can talk about the hostages."
    },
    demandMedical: {
        text: "One of us is hurt. We need medical help. That's what we need first.",
        audio: "suspect-demand-medical.mp3",
        recordedText: "One of us is hurt. We need medical help. That's what we need first."
    },
    cashAgain: {
        text: "You heard me. We want the money. I'm not agreeing to anything else yet.",
        audio: "suspect-cash-again.mp3",
        recordedText: "You heard me. We want the money. I'm not agreeing to anything else yet."
    },
    safetyAgain: {
        text: "I need to know we can all come out safely. That's what matters now.",
        audio: "suspect-safety-again.mp3",
        recordedText: "I need to know we can all come out safely. That's what matters now."
    },
    medicalAgain: {
        text: "We need help for the injured person. Can you do something about that?",
        audio: "suspect-medical-again.mp3",
        recordedText: "We need help for the injured person. Can you do something about that?"
    },
    releaseNo: {
        text: "No. Not yet. You haven't answered our demands.",
        audio: "suspect-release-no.mp3",
        recordedText: "No. Not yet. You haven't answered our demands."
    },
    releaseOne: {
        text: "All right. One person can go. The rest stay here for now.",
        audio: "suspect-release-one.mp3",
        recordedText: "All right. One person can go. The rest stay here for now."
    },
    releaseNone: {
        text: "There's nobody left for me to release. We need to finish talking.",
        audio: "suspect-release-none.mp3",
        recordedText: "There's nobody left for me to release. We need to finish talking."
    },
    listenYes: {
        text: "Okay. At least you're listening. Let's talk.",
        audio: "suspect-listen-yes.mp3",
        recordedText: "Okay. At least you're listening. Let's talk."
    },
    listenNo: {
        text: "I already told you what we want. Stop asking the same question.",
        audio: "suspect-listen-no.mp3",
        recordedText: "I already told you what we want. Stop asking the same question."
    },
    safetyYes: {
        text: "Nobody else needs to get hurt. I'll hear you out.",
        audio: "suspect-safety-yes.mp3",
        recordedText: "Nobody else needs to get hurt. I'll hear you out."
    },
    safetyNo: {
        text: "Words aren't enough. I don't trust you yet.",
        audio: "suspect-safety-no.mp3",
        recordedText: "Words aren't enough. I don't trust you yet."
    },
    timeYes: {
        text: "All right. We'll keep talking, but we need to see progress.",
        audio: "suspect-time-yes.mp3",
        recordedText: "All right. We'll keep talking, but we need to see progress."
    },
    timeNo: {
        text: "You're stalling. We're running out of patience.",
        audio: "suspect-time-no.mp3",
        recordedText: "You're stalling. We're running out of patience."
    },
    termsYes: {
        text: "That's a start. I'm willing to discuss what happens next.",
        audio: "suspect-terms-yes.mp3",
        recordedText: "That's a start. I'm willing to discuss what happens next."
    },
    termsNo: {
        text: "No deal. I want a real answer, not another promise.",
        audio: "suspect-terms-no.mp3",
        recordedText: "No deal. I want a real answer, not another promise."
    },
    warning: {
        text: "Enough! Take us seriously. Someone is going to get hurt.",
        audio: "suspect-warning.mp3",
        recordedText: "Enough! Take us seriously. Someone is going to get hurt."
    },
    surrender: {
        text: "Okay. It's over. I'm surrendering.",
        audio: "suspect-surrender.mp3",
        recordedText: "Okay. It's over. I'm surrendering."
    },
    repeat: {
        text: "You keep saying the same thing. Give me a different answer.",
        audio: "suspect-repeat.mp3",
        recordedText: "You keep saying the same thing. Give me a different answer."
    }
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
