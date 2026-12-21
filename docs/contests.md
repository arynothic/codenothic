# Contests and rankings

Registration is idempotent and stays available until the contest end. The server verifies the contest window, the participant and the pinned problem revision during submission creation. The relevant contest row is locked while this decision is made. Finalization acquires the incompatible lock and waits for pending judge submissions.

Standings follow submission creation time, then stable submission ID. Compilation and infrastructure errors do not count toward penalties. Only the first accepted solution per problem earns credit. Unsolved problems do not add time penalties.

| Policy | Score | Tie breakers |
| --- | --- | --- |
| ACM | One per solved problem | Lower total elapsed minutes plus wrong-attempt penalties |
| Points | Full problem points on first acceptance | More solved problems, then lower penalty |
| Penalty | Problem points minus elapsed minutes and wrong-attempt penalties, with a one-point floor | More solved problems, then lower penalty |

Ranks use competition ordering such as 1, 2, 2, 4. The worker recalculates standings after contest entries complete. It also processes upcoming reminders, start events and final settlement. Rank changes and lifecycle notifications are persisted and sent through the same outbox as verdicts.

Rated participants with judged contest attempts receive an Elo-based update. For each player, actual performance is the fraction of opponents beaten, with half credit per tie. Expected performance is the Elo logistic expectation against the mean rating of the other players. The rating changes by the rounded product of `RATING_K_FACTOR` and the difference between actual and expected performance, then clamps to 100–4000. The default starting rating is 1500 and the default K factor is 32. Single-player contests preserve ratings. This formula is linear after sorting and is distinct from Codeforces rating.

Settlement serializes ratings across contests and writes rating history and final status in the same transaction. Weekly and monthly rankings use distinct first solves in the past 7 and 30 days. The global table ranks by rating, then solved count. Contest rankings use persisted judge standings. A generation-keyed Redis sorted set caches the top 500 rows for 45 seconds, with PostgreSQL fallback and deeper pages read from SQL.

Global rank changes compare the current ratings with the ratings immediately before the most recently settled rated contest, holding current solved counts fixed as tie breakers. Contest rankings show the change since the participant's last persisted rank update.
