import { db } from "@/db";
import {
  bcsNewspaperDailyLogs,
  bcsNewspaperMonthlyAudits,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export interface NewspaperSeedSummary {
  todayLogical: string;
  yesterdayLogical: string;
  dailyLogsUpserted: number;
  monthlyAuditUpserted: boolean;
}

export async function seedNewspaperDemoData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<NewspaperSeedSummary> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const yesterdayLogical = shiftIsoDate(todayLogical, -1);
  const currentMonth = todayLogical.slice(0, 7);

  // 1. Upsert Yesterday's Completed 2-Hour (4x30m) Daily Log
  await db
    .insert(bcsNewspaperDailyLogs)
    .values({
      userId,
      logDate: yesterdayLogical,
      sessionMode: "weekday_4x30",
      pdfName: "২৬_১২_২৬_পত্রিকা_সমাচার_.pdf",
      englishTitle: "We need an accountable upper house elected by the people",
      englishSource: "The Daily Star",
      englishPage: "p. 11",
      englishThemeTab: 2,
      englishWordCount: 940,
      pass1ReadSecs: 575,
      readingWpm: 98,
      pass1Done: true,
      pass2Done: true,
      pass3Done: true,
      banglaTitle: "ভারত-বাংলাদেশ বাণিজ্যে ভারসাম্য ও বিকল্প কৌশল",
      banglaSource: "Prothom Alo",
      banglaPage: "p. 8",
      banglaThemeTab: 4,
      banglaReadDone: true,
      skipSummary:
        "Merged 2 duplicate tariff columns; skipped 4 PR/sports pieces (~4.0 hrs saved).",
      block1Done: true,
      collocations: [
        {
          chunkEn: "ensure democratic accountability",
          meaningBn: "গণতান্ত্রিক জবাবদিহিতা নিশ্চিত করা",
        },
        {
          chunkEn: "address bilateral trade imbalances",
          meaningBn: "দ্বিপাক্ষিক বাণিজ্য ঘাটতি দূর করা",
        },
        {
          chunkEn: "safeguard constitutional checks",
          meaningBn: "সাংবিধানিক ভারসাম্য রক্ষা করা",
        },
      ],
      mentorSentences: [
        "Without transparent proportional representation, an upper chamber risks becoming a rubber stamp rather than a constitutional check.",
      ],
      sentenceCombiningDone: true,
      translationDone: true,
      translationScore25: 16,
      translationTrapsNote:
        "Fixed missing article before 'Upper House' and switched passive Bangla clauses to active SVO.",
      block2Done: true,
      focusErrors: [
        "Tense Shifts",
        "Subject-Verb Agreement (-s / am-is-are)",
      ],
      outlineDone: true,
      writingTaskType:
        "15m Phone-Down: 100-word Summary OR 130-word Analytical Paragraph (reuse 3 of today's 5 collocations).",
      handwrittenDone: true,
      handwrittenWordsEst: 155,
      writingScore10: 6.5,
      weakestSentencesNote:
        "Upgraded: 'Senate stop bad law' -> 'An elected Senate can scrutinize hasty bills before passage.'",
      khataNoteSummary:
        "Tab 02: Article 70 (floor-crossing) & Article 142 (amendment check) in 100-seat proportional Senate debate [Daily Star, p. 11]",
      khataLoggedDone: true,
      block3Done: true,
      shadowingDone: true,
      shadowingPasses: 5,
      speakingDrillDone: true,
      speakingTop3Slips:
        "1) 'Parliament have' -> 'Parliament has'  2) 'check and balances' -> 'checks and balances'",
      vivaQaDone: true,
      block4Done: true,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [bcsNewspaperDailyLogs.userId, bcsNewspaperDailyLogs.logDate],
      set: {
        sessionMode: "weekday_4x30",
        englishTitle:
          "We need an accountable upper house elected by the people",
        englishSource: "The Daily Star",
        englishPage: "p. 11",
        englishThemeTab: 2,
        englishWordCount: 940,
        pass1ReadSecs: 575,
        readingWpm: 98,
        pass1Done: true,
        pass2Done: true,
        pass3Done: true,
        banglaTitle: "ভারত-বাংলাদেশ বাণিজ্যে ভারসাম্য ও বিকল্প কৌশল",
        banglaSource: "Prothom Alo",
        banglaPage: "p. 8",
        banglaThemeTab: 4,
        banglaReadDone: true,
        block1Done: true,
        translationDone: true,
        translationScore25: 16,
        handwrittenDone: true,
        handwrittenWordsEst: 155,
        writingScore10: 6.5,
        khataNoteSummary:
          "Tab 02: Article 70 (floor-crossing) & Article 142 (amendment check) in 100-seat proportional Senate debate [Daily Star, p. 11]",
        khataLoggedDone: true,
        block2Done: true,
        block3Done: true,
        shadowingDone: true,
        shadowingPasses: 5,
        speakingDrillDone: true,
        vivaQaDone: true,
        block4Done: true,
        updatedAt: now,
      },
    });

  // 2. Upsert Today's Realistic In-Progress 2-Hour (4x30m) Daily Log (Dec 27 PDF Triage)
  await db
    .insert(bcsNewspaperDailyLogs)
    .values({
      userId,
      logDate: todayLogical,
      sessionMode: "weekday_4x30",
      pdfName: "২৭_১২_২৬_পত্রিকা_সমাচার_.pdf",
      englishTitle:
        "Ahead of COP32, Bangladesh needs to set its climate priorities right",
      englishSource: "The Daily Star",
      englishPage: "p. 10",
      englishThemeTab: 3,
      englishWordCount: 830,
      pass1ReadSecs: 445,
      readingWpm: 112,
      pass1Done: true,
      pass2Done: true,
      pass3Done: false,
      banglaTitle: "ব্যাংক খাত ২০২৬: কাঠামোগত সংস্কার ও তারল্য সংকট",
      banglaSource: "Bonik Barta",
      banglaPage: "p. 6",
      banglaThemeTab: 1,
      banglaReadDone: true,
      skipSummary:
        "Merged 3 duplicate BSEC IPO articles & 3 Upper House columns; skipped 5 PR/sports/noise columns (~4.5 hrs saved).",
      block1Done: true,
      collocations: [
        {
          chunkEn: "curb inflationary pressures",
          meaningBn: "মূল্যস্ফীতির চাপ নিয়ন্ত্রণ করা",
          sourceSentence:
            "Tight monetary policy alone cannot curb inflationary pressures without supply-chain reform.",
        },
        {
          chunkEn: "exacerbate structural vulnerabilities",
          meaningBn: "কাঠামোগত দুর্বলতা আরও বাড়িয়ে দেওয়া",
          sourceSentence:
            "Rising debt-servicing costs exacerbate structural vulnerabilities in climate-exposed districts.",
        },
        {
          chunkEn: "restore public confidence",
          meaningBn: "জনগণের আস্থা ফিরিয়ে আনা",
          sourceSentence:
            "Transparent bank audits are essential to restore public confidence in commercial lenders.",
        },
        {
          chunkEn: "mobilise climate adaptation funds",
          meaningBn: "জলবায়ু অভিযোজন তহবিল সংগ্রহ করা",
          sourceSentence:
            "Ahead of COP32, Dhaka must mobilise climate adaptation funds as grants rather than loans.",
        },
        {
          chunkEn: "curtail private-sector lending",
          meaningBn: "বেসরকারি খাতে ঋণপ্রবাহ সংকুচিত করা",
          sourceSentence:
            "Carrying 33.8% NPLs, risk-averse banks continue to curtail private-sector lending.",
        },
      ],
      mentorSentences: [
        "Although Bangladesh accounts for less than 0.5% of global emissions, its coastal economy absorbs disproportionate climate shocks, thereby demanding grant-based adaptation finance.",
        "As non-performing loans climbed to 33.8%, risk-averse banks curtailed private-sector lending and parked excess liquidity in Treasury bills.",
      ],
      sentenceCombiningDone: true,
      translationDone: false,
      translationScore25: 18,
      translationTrapsNote:
        "Watch SOV->SVO word order; use 'comply with' (not 'comply to') & 'the' before central bank.",
      block2Done: false,
      focusErrors: [
        "Tense Shifts",
        "Subject-Verb Agreement (-s / am-is-are)",
      ],
      outlineDone: true,
      writingTaskType:
        "15m Phone-Down: 100-word Summary OR 130-word Analytical Paragraph (reuse 3 of today's 5 collocations).",
      handwrittenDone: true,
      handwrittenWordsEst: 165,
      writingScore10: 7.5,
      weakestSentencesNote:
        "Upgraded: 'Inflation affect poor people' -> 'Persistent food inflation disproportionately erodes household purchasing power.'",
      khataNoteSummary:
        "Tab 07: UN LDC graduation extended to Nov 24, 2029 — buys EU GSP+ & FTA transition runway [Dec 27 PDF, p. 14]",
      khataLoggedDone: true,
      block3Done: false,
      shadowingDone: false,
      shadowingPasses: 3,
      speakingDrillDone: false,
      speakingTop3Slips:
        "1) 'banks gives' -> 'banks give'  2) 'discuss about COP32' -> 'discuss COP32'  3) stress on 'in-FLA-tion'",
      vivaQaDone: false,
      block4Done: false,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [bcsNewspaperDailyLogs.userId, bcsNewspaperDailyLogs.logDate],
      set: {
        sessionMode: "weekday_4x30",
        pdfName: "২৭_১২_২৬_পত্রিকা_সমাচার_.pdf",
        englishTitle:
          "Ahead of COP32, Bangladesh needs to set its climate priorities right",
        englishSource: "The Daily Star",
        englishPage: "p. 10",
        englishThemeTab: 3,
        englishWordCount: 830,
        pass1ReadSecs: 445,
        readingWpm: 112,
        pass1Done: true,
        pass2Done: true,
        banglaTitle: "ব্যাংক খাত ২০২৬: কাঠামোগত সংস্কার ও তারল্য সংকট",
        banglaSource: "Bonik Barta",
        banglaPage: "p. 6",
        banglaThemeTab: 1,
        banglaReadDone: true,
        skipSummary:
          "Merged 3 duplicate BSEC IPO articles & 3 Upper House columns; skipped 5 PR/sports/noise columns (~4.5 hrs saved).",
        block1Done: true,
        collocations: [
          {
            chunkEn: "curb inflationary pressures",
            meaningBn: "মূল্যস্ফীতির চাপ নিয়ন্ত্রণ করা",
            sourceSentence:
              "Tight monetary policy alone cannot curb inflationary pressures without supply-chain reform.",
          },
          {
            chunkEn: "exacerbate structural vulnerabilities",
            meaningBn: "কাঠামোগত দুর্বলতা আরও বাড়িয়ে দেওয়া",
            sourceSentence:
              "Rising debt-servicing costs exacerbate structural vulnerabilities in climate-exposed districts.",
          },
          {
            chunkEn: "restore public confidence",
            meaningBn: "জনগণের আস্থা ফিরিয়ে আনা",
            sourceSentence:
              "Transparent bank audits are essential to restore public confidence in commercial lenders.",
          },
          {
            chunkEn: "mobilise climate adaptation funds",
            meaningBn: "জলবায়ু অভিযোজন তহবিল সংগ্রহ করা",
            sourceSentence:
              "Ahead of COP32, Dhaka must mobilise climate adaptation funds as grants rather than loans.",
          },
          {
            chunkEn: "curtail private-sector lending",
            meaningBn: "বেসরকারি খাতে ঋণপ্রবাহ সংকুচিত করা",
            sourceSentence:
              "Carrying 33.8% NPLs, risk-averse banks continue to curtail private-sector lending.",
          },
        ],
        mentorSentences: [
          "Although Bangladesh accounts for less than 0.5% of global emissions, its coastal economy absorbs disproportionate climate shocks, thereby demanding grant-based adaptation finance.",
          "As non-performing loans climbed to 33.8%, risk-averse banks curtailed private-sector lending and parked excess liquidity in Treasury bills.",
        ],
        sentenceCombiningDone: true,
        translationScore25: 18,
        translationTrapsNote:
          "Watch SOV->SVO word order; use 'comply with' (not 'comply to') & 'the' before central bank.",
        focusErrors: [
          "Tense Shifts",
          "Subject-Verb Agreement (-s / am-is-are)",
        ],
        outlineDone: true,
        handwrittenDone: true,
        handwrittenWordsEst: 165,
        writingScore10: 7.5,
        weakestSentencesNote:
          "Upgraded: 'Inflation affect poor people' -> 'Persistent food inflation disproportionately erodes household purchasing power.'",
        khataNoteSummary:
          "Tab 07: UN LDC graduation extended to Nov 24, 2029 — buys EU GSP+ & FTA transition runway [Dec 27 PDF, p. 14]",
        khataLoggedDone: true,
        shadowingPasses: 3,
        speakingTop3Slips:
          "1) 'banks gives' -> 'banks give'  2) 'discuss about COP32' -> 'discuss COP32'  3) stress on 'in-FLA-tion'",
        updatedAt: now,
      },
    });

  // 3. Upsert Month 0 Baseline Zero-AI Audit
  await db
    .insert(bcsNewspaperMonthlyAudits)
    .values({
      userId,
      auditMonth: currentMonth,
      auditDate: todayLogical,
      unseenReadingWpm: 78,
      errorsPer100Words: 14.5,
      timedEssayWords55m: 285,
      speaking60sSlips: 8,
      khataCitationsCount: 1,
      notes:
        "Month 0 Sample Baseline: 2h/day (4x30m) schedule saves +1h/day for Math & static basics while fixing Tense + SVA mechanics.",
      updatedAt: now,
    })
    .onConflictDoNothing();

  return {
    todayLogical,
    yesterdayLogical,
    dailyLogsUpserted: 2,
    monthlyAuditUpserted: true,
  };
}
