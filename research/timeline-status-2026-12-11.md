# Timeline status check, 2026-12-11

Scope: every entry in `src/timeline/entries.ts` except `crouzeix` and `zeros`, checked for changes after the
2026-10-29 refresh (after 2026-11-15 for `s6`, `eth` and `quasirh`, which carry 15 November reviews).
The file has 30 ids, not 29. Every quote below comes from a page I opened during this session.
"No change found" means I looked and found nothing; it does not mean nothing happened.

---

## Priority entries (claims under review)

### navierstokes: proposed change (medium confidence)

- **caveat**: old: "No independent check yet; a 6 Oct preprint finds places where the Lean statements are weaker than the paper's."
  → proposed: "Zhen Lei and Xiao Ren have written a two-part, self-contained human account of the proof (arXiv:2609.35406, revised 18 Nov; arXiv:2611.06869, 4 Nov). They claim no original contribution and do not state a verdict. The Clay Institute has posted no ruling. A 6 Oct preprint finds places where the Lean statements are weaker than the paper's."
  - https://arxiv.org/abs/2611.06869 (v1 4 Nov 2026), comments: "This article gives a self-contained account of the pulse correction part of OpenAI's paper. We claim no original mathematical contribution". Abstract: "Together, the two papers present a readable and accessible account of OpenAI's Finite Time Blowup for Navier-Stokes."
  - https://arxiv.org/abs/2609.35406 (Part I: v1 28 Sep, v2 29 Sep, v3 18 Nov 2026): "This paper gives a readable and accessible version of the profile-construction part of OpenAI's manuscript" … "We regard OpenAI's work as a major advance on the Navier-Stokes Millennium Prize Problem."
- **ladder.checked**: false → true? This is a judgment call. Two named PDE analysts re-derived the whole argument in public, which fits "re-proved it in public". But they never write "we verified", and press coverage still calls the result unverified. If you keep it false, change the caveat anyway: "No independent check yet" is now too strong.
- **Unchanged, checked**:
  - Clay news page https://www.claymath.org/news/navier-stokes-announcement/: no Navier–Stokes update after 11 Sep.
  - The 4 Dec "Millennium Prize Problems Update" (https://www.claymath.org/news/millennium-prize-problems-update/) repeats that "the unhurried nature of the evaluation process remains valuable". It dates the CMI Navier–Stokes statement to 10 September; the news page says 11 September.
  - The Wikipedia priority-controversy page (last edited 10 Dec) has no events after 13 Oct.
  - The openai/NavierStokesAndEuler repo has no commits since 10 Sep.
- **New related event**: see "New events" below. Alpöge–Buckmaster claimed **unforced** blowup on 20 Nov. It is not a change to this entry, but the entry's framing ("the Millennium problem") may want a pointer.

### yangmills: proposed change (high confidence on facts, medium on `checked`)

- **caveat**: old: "Lean covers pure Yang–Mills existence only; nothing public to check yet."
  → proposed: "The Lean code submitted on 28 Oct is public (yang-mills-group/OpenAI-YM-20261028). The Yang–Mills group's 10 Nov assessment finds that it constructs a Wightman QFT as a scaling limit of 4D Wilson lattice gauge theory for every simple compact group. It does not prove a unique infinite-volume limit or a mass gap, and the group writes 'We do not claim to fully understand the proof yet.' QCD is not covered."
  - https://raw.githubusercontent.com/yang-mills-group/YM/main/docs/assessment-1.pdf ("Nov 10, 2026 release"): "In our judgment the submission proves that a relativistic quantum field theory satisfying the Wightman axioms can be constructed as a scaling limit of four-dimensional Wilson lattice gauge theory for any simple compact gauge group. It does not prove that the infinite-volume limit is unique or that there is a mass gap."
  - Same document: "Validation. A clean rebuild, axiom audit, and Comparator check passed." … "It does not draw on the separate informal proof manuscript. We used OpenAI's Astra to assist with the digestion of the supplied Lean code. We do not claim to fully understand the proof yet." Its authors: "This document was prepared by Michael R. Douglas, Arthur Jaffe, Ron Nissim and Fred Rajasekaran … and approved by the entire group."
  - https://github.com/yang-mills-group/YM README: QCD and chiral SU(5) proposals belong to a separate results repository. There was a second OpenAI submission on 4 Nov and an Alpöge–Sussman submission on 15 Nov, listed as "work in progress". Also: "Posting a submission does not constitute endorsement or certification of its claims."
  - Scientific American, 11 Nov 2026 (updated 12 Nov): https://www.scientificamerican.com/article/openais-shepherds-affirm-blockbuster-physics-result/. It reports the committee's 9 Nov statement that the result "proves the existence of pure Yang-Mills theory".
- **story**: "OpenAI has withheld the AI output until then" is outdated, because the Lean code has been public since around 10 Nov. Also, the assessment works from the Lean code only, so "the physicists are writing the result up themselves" does not describe what was released.
- **statement**: "and QCD with quarks" is not covered by the assessment. Consider limiting it to pure Yang–Mills, or flagging QCD as unreleased.
- **ladder.checked**: false → true? Independent physicists (with no OpenAI connection other than using its Astra model) checked the formal statements against the problem's requirements and rebuilt the proof. They do not claim to understand it, and the formal checks were run with Astra's help. Medium confidence. It depends on whether "reviewed" in your definition requires understanding the proof.
- **sources**: add the assessment PDF and the yang-mills-group/YM repo.

### eth: no change found after the 15 Nov review

- Checked https://ethdiscussion.blog/, which has posts on 26, 29 and 30 Oct and 1 and 12 Nov.
  - The 12 Nov post only publishes OpenAI's prompt.
  - The comments on "New Results Related to ETH" (https://ethdiscussion.blog/2026/11/01/announce-your-results/), up to 30 Nov, are follow-ups and consequences: Szeider (16 Nov), Chuhang Ding (30 Nov; Lean of Appendix D bounds). None is a verdict or an error report.
- The organizers have posted no verdict. I found no withdrawal or error.
- Noted for the story, no rung change: follow-up papers by experts use OpenAI's construction. Szeider's 9 Nov comment cites Vassilevska Williams–Zamir (arXiv:2611.09764, refuting the k-Clique Hypothesis) and Alman–Li–Pant–Pratt–Williams (arXiv:2611.05082, refuting the hyperclique conjecture), "both with a decomposition of the identity matrix taken from OpenAI's proof". I did not open those two abstracts.

### quasirh: no change found after 15 Nov

- No new expert review or Quanta follow-up surfaced. openai/math `history.md` (https://raw.githubusercontent.com/openai/math/main/history.md) lists no withdrawal or revision of the quasi-RH manuscripts after 7 Oct.
- New follow-up, not a check: XinHang Ji, arXiv:2611.16665 (12 Nov, v2 15 Nov), "Proof of the Quasi Riemann Hypothesis using ℚ[i]", which uses "quartic Gauss sums in place of the cubic Gauss sums in OpenAI's original proof" and gets Re s > 599/600.
- **Context to consider**: on 20 Nov Alpöge announced a Lean proof of RH. On 21 Nov the Lean FRO and Mathlib Initiative certified it (see "New events"). If that holds, quasi-RH is a corollary, and the entry's framing ("none near the edges") may want a note.

### dying: proposed changes (high confidence on `who`/`checked`; medium on `date`)

- **who** (discrepancy, contradicted by primary sources): old: "Ahmed Bou-Rabee (with ChatGPT and Claude)".
  - The proof of Kozma–Nitzan's Conjecture 3 first appeared as a Lean development by **Justin Leder (Anthropic), written by Claude**. Bou-Rabee then prompted ChatGPT 5.6 Sol and Claude Fable 5.1 to explain and extend it (5 Sep).
  - Leder README (commit 795efb86, authored 2026-08-28T19:22Z by jleder@anthropic.com): https://raw.githubusercontent.com/anthropics/formal-math/795efb86f191735c5481675763537cfb4ff37e55/percolation/README.md. Quotes: "**Author.** Justin Leder" … "written by an AI system (Anthropic's Claude models) working autonomously under the direction of Justin Leder; no human wrote or edited the Lean code." … "This development proves Conjecture 3".
  - Blanc-Renaudie, arXiv:2610.10502, p.1: "It all started with a leak of 100,000 lines of Lean [13], with a manuscript [12] … Bou Rabee then prompted an AI to explain and extend [5] the proof". Ref [5]: "ChatGPT 5.6 Sol and Claude Fable 5.1, prompted by A. Bou-Rabee … 5 September 2026."
  - Wikipedia AI list (raw wikitext, rev. 2026-12-11) agrees: "Claude, directed by Justin Leder, proved the dying percolation conjecture for bond percolation by establishing Conjecture 3 of Gady Kozma and Shahaf Nitzan."
  - OpenAI also has preprints on this. Gouéré, arXiv:2610.30063, abstract: "an exposition of the recent proof of the Kozma-Nitzan conjecture provided by OpenAI". His refs [9], [10] are OpenAI's "Critical bond and site percolation on the cubic lattice" and "No percolation at criticality on quasi-transitive graphs".
  - Suggested who: "Claude (Anthropic), directed by Justin Leder; explained and extended by Ahmed Bou-Rabee with ChatGPT and Claude; OpenAI proofs followed".
- **date**: 2026-09-12 (approx) → 2026-08-28. Evidence: the commit date above. Wikipedia's row also cites "date=28 August 2026". Medium confidence: the folder was not merged into `main` (the GitHub compare of 795efb86 against `main` returns "diverged"), and Blanc-Renaudie calls it a "leak".
- **origin**: per Leder's README the Lean was AI-written with "no human wrote or edited the Lean code", which may argue for `ai` rather than `ai-assisted`. Low priority.
- **ladder.checked**: false → true (high confidence). Independent probabilists have re-proved it in public:
  - Blanc-Renaudie, arXiv:2610.10502 (7 Oct 2026; predates the snapshot). Comments: "human-written proof reconstructed from AI's ideas". Text: "Even the specialists who checked the proof were unsure about the details".
  - Gouéré, arXiv:2610.30063 (21 Oct 2026). Exposition.
  - **New since the refresh**: Joost Jorritsma, arXiv:2612.12949 (8 Dec 2026), "Exploration-based proof of the Kozma-Nitzan inequality". Abstract: "We give a proof of the pre-FKG Kozma-Nitzan inequality, which implies θ(p_c)=0 for bond percolation on Z^d, d≥3." Text: "The conjecture has since been proved by AI systems [3, 8, 9]."
- **caveat**: "Expert review still in progress." → e.g. "Not refereed; three human-written proofs (Blanc-Renaudie, Gouéré, Jorritsma) have appeared on arXiv."
- **sources**: add arXiv 2610.10502, 2612.12949, and Leder's README at the pinned commit. The link at `tree/main/percolation` now returns 404.

### kls: no rung change; new arXiv version

- arXiv 2610.01447 now has **v3, 27 Nov 2026 (75 KB, "77 pages, 3 figures")**, down from 148 KB in v2. I did not find a reason for the revision. No journal-ref. https://arxiv.org/abs/2610.01447
- No error reports found. The HongruZhao/KLS500 repo has had no commits since 8 Oct.

### localsmoothing: caveat update proposed (medium); `checked` stays false

- **caveat**: old: "…the paper is not yet independently reviewed, and an external audit has begun."
  → proposed: add the two partial independent developments below.
  - Xi-Nan Ma and Jingyong Zhu, arXiv:2611.03214 (2 Nov 2026), prove the quaternionic Monge–Ampère Dirichlet problem in general. The abstract says: "The claim [22, Theorem A.1] by OpenAI on Sogge's local smoothing conjecture is a special case of our theorem." That is an independent proof of one key ingredient, not of the whole argument. https://arxiv.org/abs/2611.03214
  - Xiangyu Wang, arXiv:2611.30274 (23 Nov, v2 24 Nov 2026), "OpenAI's proof of the local smoothing conjecture: A harmonic analytic perspective". It is an exposition: "This note presents OpenAI's proof of the local smoothing conjecture." It makes no verdict claim. Comments: "Revised using Claude". https://arxiv.org/abs/2611.30274
- I found no audit result and no withdrawal. openai/math `history.md` has no local-smoothing entry after 26 Oct.
- Wikipedia (Local smoothing conjecture): "As of November 2026 … the claim has not gone through academic review."

### harmonic3d: discrepancy in story/date (high confidence)

- **story**: "posted in OpenAI's math release on 23–24 September". The manuscripts are *dated* 23–24 September, but they became public on **6 October 2026**.
  - GitHub API: both linked folders were first committed in `adc7f124` "Initial commit", 2026-10-06T21:58:50Z, and the openai/math repo was created 2026-10-06T21:47:02Z.
  - 36Kr, 10 Oct 2026 (https://eu.36kr.com/en/p/4019356333002630): "On October 6, OpenAI publicly released the first batch of 722 mathematical manuscripts on GitHub." … "One of these manuscripts is 175 pages long, explicitly targeting the 4D Kakeya conjecture."
  - Suggested: "dated 23–24 September and released in OpenAI's 6 October math release". You may keep `date` as the manuscript date, but say so.
- Status: no change found. No review, no Lean, no withdrawal listed in `history.md`.

### kothe: no change found

- arXiv 2609.07996: still v1 (7 Sep), no journal-ref. arXiv 2609.15080: still v1 (14 Sep), no journal-ref.
- Wikipedia (rev. 2026-12-11) still lists no peer review. I found no ring-theory review.

---

## Other entries

### graham: no rung change; minor date precision

- Pham–Sauermann, arXiv:2602.15797: only v1, **17 Feb 2026**, no journal-ref. https://arxiv.org/abs/2602.15797
- Optional: `date` 2026-02-15 (approx) → 2026-02-17, and drop `approx`.

### e8: no change found

- Searched Math Inc and the Lean community. Nothing new after October.
- Side note: the Lean community blog (https://leanprover-community.github.io/blog/posts/SpherePacking-1, via search snippet, not opened) says the work rested on a human blueprint, which bears on `origin: 'ai'`. Not verified, so no proposal.

### unitdistance: no rung change; firmer citation available

- Sawin's improvement is a public preprint, arXiv:2605.20579 (20 May 2026), "An explicit lower bound for the unit distance problem". Abstract: "contain more than $n^{1.014}$ pairs of points separated by a distance exactly $1$".
- The story can drop "reportedly" and cite it. https://arxiv.org/abs/2605.20579
- arXiv 2605.20695: still v1, no journal-ref.

### borsuk: no change found

- The GitHub repo has had no commits since 27 May.
- Yibo Ji's arXiv:2608.12561 (same 321-point example) is **withdrawn** (v2, 14 Aug). Comments say it had already been posted at maaxgrin/borsuk-63-counterexample. That is not an independent check.
- Wikipedia (edited 7 Dec) still has no confirmation of OpenAI's dimension-9 claim.

### cycles: no change found

- arXiv 2607.16356 (Oum, v3 1 Aug) and 2607.15399 (Geelen, v1 16 Jul): no journal-ref.

### jacobian: no change found

- No journal version found. Isabelle AFP entry: https://isa-afp.org/entries/Jacobian_Counterexample.html.

### dgg: proposed change, `formalized` false → true (Isabelle) (high confidence; predates the snapshot)

- Archive of Formal Proofs entry by Arthur Freitas Ramos, David Barros Hulak and Ruy J. G. B. de Queiroz, dated 22 July 2026: https://isa-afp.org/entries/Dinitz_Garg_Goemans_Counterexample.html. Abstract: "This entry verifies the finite counterexample announced by Dmitry Rybin in July 2026." It checks the cost-58 fractional flow and the ≥60 bound for every unsplittable routing within +15.
- Proof assistant: **Isabelle/HOL**, not Lean. The `Ladder` comment says "(Lean)"; you may want to make it "machine-checked (Lean, Isabelle…)" as the jacobian entry already implies.
- Add as a source.
- `published` stays false. Wikipedia's "Counterexample published" refers to the post on X, not a journal.
- Related, not a check: arXiv:2611.23244 (Ge, Xie, Li, Li) characterizes the counterexamples behind Rybin's topology.

### fields: no change (prize entry; ladder not re-examined)

### ehrhart: no change found

- The Lean file in openai/ten-proofs dates from 2026-08-02. Wikipedia's text says "On 2 October", but its own citation says 2 August.
- Sienicki & Sienicki's human audit, arXiv:2608.14673 (v3 9 Sep), predates the snapshot. Wikipedia says they "consider its status as incomplete with possible unresolved proof gaps"; I could not confirm that from the abstract. Consider a caveat only if you read the paper.

### sendov: no change found

- Tao's Lean repo teorth/sendov (created 12 Aug) formalizes his 12 Aug digestion, and its README calls it a formalization of "Sendov's conjecture and the Phelps–Rodriguez conjecture". I found no journal version.
- Follow-ups (arXiv 2611.37234, 2611.23039) are new proofs or variants, not reviews.

### hadamard: no change found

- Egan et al. v2 (3 Nov) is already the linked version and still says "The smallest open order is now 2396 = 4 · 599", which matches the caveat.

### elliptic: no rung change; caveat may be refreshed (medium)

- Dujella's table (https://web.math.pmf.unizg.hr/~duje/tors/rankhist.html) still gives rank ≥ 32 (Elkies–Klagsbrun–Li, 2026) as the record.
- The leaderboard now lists **nine** curves of rank ≥ 32 and none ≥ 33: https://elliptic-rank.icarm.cloud/curves?minrank=32.
- Dujella: "The exact rank of all nine curves of rank ≥ 32 known as of 8 December 2026 has been determined by R. Jain … under the Riemann Hypothesis for Dedekind zeta functions" (rankbound v3.2, 8 Dec 2026).
- Curve 302 page (commentary edited 25 Nov): "BSD + GRH certified to rank 31". This is consistent with the current caveat.
- Optional caveat edit: "…A rank ≥ 32 curve (Elkies, Klagsbrun, Li) followed on 15 October; nine rank ≥ 32 curves were known by December."

### s6: no change found after 15 Nov

- Engel's arXiv:2609.38442 is still v1. I found no review, error report or acceptance.

### primegaps: discrepancy in `who` (high confidence)

- Old: "GPT-5.6 Pro, prompted by \"DottedCalculator\"; Lean proof by Boris Alexeev".
- The preprint itself credits **GPT 5.6 Sol**, not Pro. Since the 5 Dec 2026 re-upload it also names the prompter.
  - New PDF at commit 0d80ce3d (2026-12-05), https://github.com/DottedCalculator/ai-math/blob/main/Erdos_4_GPT_5.6_Sol.pdf, title page: "GPT 5.6 Sol, prompted by Alexander Wang". The previous version read just "GPT 5.6 Sol". The file name is also `..._GPT_5.6_Sol.pdf`.
  - Wikipedia's row also credits "Alexander Wang".
- Suggested who: "GPT-5.6 Sol, prompted by Alexander Wang (\"DottedCalculator\"); Lean proof by Boris Alexeev".
- Status: no change. No arXiv or journal version found.

### sandwich: discrepancy in date (high confidence)

- The proof is from **2025**: Behague, Iľkovič, Montgomery, "A proof of the Kim-Vu sandwich conjecture", arXiv:2510.20765, v1 **23 Oct 2025**, v2 8 Dec 2025, no journal-ref. https://arxiv.org/abs/2510.20765
- The entry's date (2026-09-18) is the Quanta coverage date. Either say "proved in Oct 2025, covered by Quanta Sept 2026" or reconsider whether it belongs on a 2026 timeline.
- Status: no change (`published` still false).

### flt: no change found

- anthropics/fermats-last-theorem has had no commits since 24 Sep.

### eulerforced: no change found

- No new public release of the "hypodissipative Navier–Stokes version" found. Buckmaster's GitHub has only `fluid_lean` (8 Sep) and `navier-stokes` (20 Nov, unforced NS, see below).
- The caveat may want a pointer to the 20 Nov unforced claim.

### translation: no change found

- arXiv 2610.08144 is still v1 (6 Oct).

### threesum: proposed change, `checked` false → true (medium)

- Chan, Itakura, Ma, Yu, arXiv:2610.42012 (v1 **30 Oct 2026**, v2 14 Nov), give a different, simpler truly subquadratic 3SUM algorithm and derandomize the real-input cases. https://arxiv.org/abs/2610.42012
  - The paper treats the result as established: "Recently, Anthropic found the first truly subcubic algorithm for the all-pairs shortest paths (APSP) problem and the first truly subquadratic algorithm for the 3SUM problem, as announced and presented by Alman and Vassilevska Williams [AW26]."
  - It also cites an earlier independent simplification: "Karingula and Lovett [KL26] have already presented a simplification … of the main subroutine".
  - AI disclosure: "We have verified the correctness and originality of all content". That refers to their own content.
- Caveat: these re-prove "truly subquadratic", not the exact exponents 1.9992 and 2.9995. If you keep `checked` false, consider a caveat noting the independent simplifications.
- arXiv 2610.06783 is still v1 with no journal-ref.

---

## New events since late October that are not in the timeline (no entry to change; for your consideration)

- **Unforced Navier–Stokes blowup claim**, 20 Nov 2026, L. Alpöge and T. Buckmaster. https://github.com/tristanbuckmaster/navier-stokes. Abstract of the 79-page paper: "…for which the solutions of the three-dimensional Navier–Stokes equations without force blow up in finite time." Also: "The certificate will be released soon". The repo README says: "The certificate whose hash the paper gives is not in this repository."
- **Riemann Hypothesis, Lean proof**, announced by Alpöge on 20 Nov. Lean FRO and Mathlib Initiative joint statement, 21 Nov (https://leanprover-community.github.io/blog/posts/riemann-hypothesis/): "We hereby certify that both the statement and the proof of the Riemann Hypothesis are correct." Clay update, 4 Dec: https://www.claymath.org/news/millennium-prize-problems-update/. This bears on the `quasirh` and `zeros` framing.
- **VP ≠ VNP**: openai/math, 23 Nov (`history.md`). anthropics/formal-math `vp-vnp` was also added on 23 Nov. Neither opened beyond commit logs.
- **OpenAI 24 Nov batch** (`history.md`): matrix multiplication exponent 9/4, strongly polynomial LP, polynomial Hirsch disproof, sunflowers. **4 Dec**: exotic 4-spheres. **anthropics/formal-math, 2 Dec**: invariant subspace counterexample on ℓ². Each is known only from commit messages and `history.md`; none verified further.

---

## Most and least sure

**Most sure**
1. `dying`: `who` is wrong (Leder/Claude first, Bou-Rabee extended), and `checked` → true (three human arXiv proofs, the newest on 8 Dec).
2. `yangmills`: the caveat "nothing public to check yet" is outdated. The Lean code and the 10 Nov assessment are public; no mass gap, no uniqueness.
3. `dgg`: `formalized` → true via the Isabelle AFP entry.
4. `primegaps`: the model is GPT-5.6 Sol, and the prompter is named Alexander Wang (5 Dec re-upload).
5. `sandwich`: the proof is from Oct 2025. `harmonic3d`: public release 6 Oct, not 23–24 Sep.

**Least sure**
1. `navierstokes` `checked` → true. The Lei–Ren two-part account is a full re-derivation, but they do not say "verified".
2. `yangmills` `checked` → true. The reviewers say they do not yet understand the proof.
3. `threesum` `checked` → true. The re-proofs cover "truly subquadratic", not the exact exponents.
4. `dying` `date` → 2026-08-28. The commit sits on an unmerged branch and was described as a leak.
5. `localsmoothing`: whether Ma–Zhu's theorem really covers OpenAI's Theorem A.1. This is only their abstract's claim.
