# Review: pack C1 variants and Concert tickets (Core combination: keep asking until a stop value)

_Made by `node tools/exam-review.js` from `exam-packs/C1.json`, with the marker run on every test answer. Don't edit by hand: change the pack file, rebuild, and run the script again._

Pack fingerprint: `8d4e1bac91c4`

**Status:** live (students see it). **Kind:** combination pack, rungs 1 Decode, 2 Put in order, 3 Fill the gaps, 4 One bullet at a time, 5 Full question.

**In this doc:** Decode: B, C · Put in order: B, C · Fill the gaps: B, C · One bullet at a time: B, C · Full question: Concert tickets, Mini golf round.

## Judgement calls for you to check

1. Variants B and C use eight new contexts (one per rung and variant), not only the car park and charity collection named in the plan, so each rung is still set somewhere different from the rung before (decision 21).
2. Stop values vary across the variants: 0 (car park, sponsored swim, paper round, running club), -1 (recycling drive, where 0 kg is a real amount) and a word (end, stop, done). The text stop values need float() or int() inside the loop; a missing cast gets the marks with the int note (decision 3).
3. Car park pair 1: while hours > 0 loses BP3 (it also stops on a negative number), as the approved bowling guidance says for > 0.
4. Concert tickets: tickets = 300 inside the loop (2025 6(e)) loses MP3 only. The output (MP4) and the loop (MP6) follow through, so one mistake costs one mark (decision 21).
5. Concert tickets: wanted < tickets (refusing a customer who wants exactly the tickets left) loses MP2 only, with MP4 and MP6 following through.
6. Concert tickets: taking the tickets away every time (outside the if) loses MP3 only; it still checks (MP2) and still shows the message (MP5).
7. Concert tickets MP2 needs both an if that tests the number input and a program that lets a customer buy exactly the tickets left (250, then 50).
8. Text stop values with int() or float() round the input (decision 34): Python stops when the stop word is typed, but the exam ignores casting, so the marker reruns the answer without those casts and gives full marks with a note telling the student to check for the stop word before converting. If it still can't run the answer, the points its tests decide are "check yourself", never a lost mark.
9. Concert tickets, asking only once before the loop (decision 34): 5/6, losing MP1. MP2, MP4 and MP6 follow through on MP1, judged on the code (an if that tests the input; a printed total in the loop; a while test against 0), because with no new input the tests can't finish.
10. Concert tickets, while tickets >= 0 (decision 34): 5/6, losing MP6. The exact test's spare input is 0, so a loop that runs on at 0 tickets asks once more without changing what MP2 sees.
11. 2026 (decision 42): in rung 1-4 BP4 (all 12 variants) the total can be output inside the loop or after it, because the bullet says only "outputs the total". Playlist and Car park examiner pair 3 now compares with showing the last value instead.
12. 2026 question, Mini golf round (6 marks): input; loop with input inside; loops while 1 to 7 inclusive; adds only valid numbers; total 0 first; outputs the total. Each named mistake loses one mark. Input only before the loop: the condition and output follow through, judged on the code.
13. The new named mistakes had to go into rung 1 options about stop values (Playlist, Car park, Charity collection), since no C1 rung 1-4 program loops over a range. Please check those wrong lines read sensibly.

## The block's named mistakes (from the brief) and where each is used

| Mistake | What it is | Used in |
| --- | --- | --- |
| `reset-in-loop` | the starting value set again inside the loop (OCR 2025 6(e)) | C1-Q3, C1-Q4 |
| `one-bound` | only one end of the range checked in the loop condition | C1-Q4 |
| `adds-before-check` | adding a value to the total before it has been checked | C1-R1C, C1-Q4 |
| `and-or-swapped` | and and or swapped in the loop condition | C1-R1B, C1-Q4 |
| `input-before-loop` | input only before the loop, so it never asks again | C1-R1C, C1-Q4 |
| `bounds-exclusive` | > or < shutting out a value at the end of the range | C1-Q4 |

## Rung 1: Decode

_Pick the line of code each bullet needs, then mark two answers like an examiner._

### Variant B: Car park (`C1-R1B`)

> A car park adds up how many hours cars have been parked in a day.
>
> Write an algorithm that:
>
> - asks the user to enter the number of hours a car was parked
> - adds the hours to a running total
> - repeats until 0 is entered
> - outputs the total number of hours.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how many hours a car was parked. Add it to a total. Keep asking until they type 0. Then show the total.

#### Part 1: Bullet to code

**Bullet 1:** asks the user to enter the number of hours a car was parked (mark point BP1)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `hours = "Enter the hours parked: "` | `hours = "Enter the hours parked: "` |  | This stores the question's text, not what the user types. Use input(). |
| `hours = input("Enter the hours parked: ")` | `hours = int(input("Enter the hours parked: "))` | **right** |  |
| `input("Enter the hours parked: ")` | `int(input("Enter the hours parked: "))` |  | This reads the hours but doesn't store them in a variable, so they can't be added up. |
| `print(hours)` | `print(hours)` |  | This shows a value. The bullet asks the user to enter the hours, so use input(). |

**Bullet 2:** adds the hours to a running total (mark point BP2)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `hours = hours + 1` | `hours = hours + 1` |  | This adds 1 to the hours. The bullet asks you to add the hours to the total. |
| `print(total + hours)` | `print(total + hours)` |  | This shows a sum, but total never changes. |
| `total = hours` | `total = hours` |  | This replaces the total with the last car's hours instead of adding to it. |
| `total = total + hours` | `total = total + hours` | **right** |  |

**Bullet 3:** repeats until 0 is entered (mark point BP3)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `for i = 1 to 10` | `for i in range(1, 11):` |  | This repeats 10 times. The question says repeat until 0 is entered. |
| `while hours != 0` | `while hours != 0:` | **right** |  |
| `while hours < 0 AND hours > 0` | `while hours < 0 and hours > 0:` |  | No number is below 0 and above 0 at once, so the loop never runs. Test hours != 0. _(named mistake: and-or-swapped)_ |
| `while hours > 0` | `while hours > 0:` |  | This stops on a negative number too. The question says until 0 is entered, so test != 0. |

**Bullet 4:** outputs the total number of hours. (mark point BP4)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `print("Total hours parked: total")` | `print("Total hours parked: total")` |  | total is inside the quotes, so the word total is shown, not its value. |
| `print("Total hours parked: " + str(hours))` | `print("Total hours parked:", hours)` |  | This shows the last value entered (0), not the total. |
| `print("Total hours parked: " + str(total))` | `print("Total hours parked:", total)` | **right** |  |

#### Part 2: Mark it like an examiner

**Pair 1** (mark point BP3: Repeats the input and the adding until 0 is entered)

Answer A (test answer G1), as shown in ERL:

```
total = 0
hours = input("Hours: ")
while hours != 0
    total = total + hours
    hours = input("Hours: ")
endwhile
print(total)
```

Answer B (test answer P1):

```
total = 0
hours = input("Hours: ")
while hours > 0
    total = total + hours
    hours = input("Hours: ")
endwhile
print(total)
```

The answer that earns it: **A**. Reasons offered:
- **(right)** A stops only when 0 is entered. B also stops on a negative number, but the question says repeat until 0 is entered.
- B is better, because a car can't be parked for a negative number of hours.
- Both earn it: they both stop when 0 is entered.

**Pair 2** (mark point BP2: Adds the hours to the total (total = total + hours))

Answer A (test answer P2), as shown in ERL:

```
total = 0
h = input("Hours parked: ")
while h != 0
    total = h
    h = input("Hours parked: ")
endwhile
print("Total: " + str(total))
```

Answer B (test answer G2):

```
total = 0
h = input("Hours parked: ")
while h != 0
    total = total + h
    h = input("Hours parked: ")
endwhile
print("Total: " + str(total))
```

The answer that earns it: **B**. Reasons offered:
- A, because total = h is shorter and does the same job.
- **(right)** B adds each car's hours to the total. A's total = h replaces the total, so it only keeps the last car.
- Neither: you need total += h to get the mark.

**Pair 3** (mark point BP4: Outputs the total)

Answer A (test answer P3), as shown in ERL:

```
total = 0
hours = input("Enter hours: ")
while hours != 0
    total = total + hours
    hours = input("Enter hours: ")
endwhile
print("Total hours: " + str(hours))
```

Answer B (test answer G3):

```
total = 0
hours = input("Enter hours: ")
while hours != 0
    total = total + hours
    hours = input("Enter hours: ")
endwhile
print("Total hours: " + str(total))
```

The answer that earns it: **B**. Reasons offered:
- A, because the message says Total hours.
- B needs str() round total to get the mark.
- **(right)** B shows total. A shows hours, which is 0 by the time the loop ends.

#### The rung question's mark scheme (the examiner pairs are its test answers)

- **BP1** (B1): Inputs the hours and stores them
  - Feedback when missed: "You did not ask for the hours. Write hours = int(input("Hours parked: "))."
- **BP2** (B6): Adds the hours to the total (total = total + hours)
  - Feedback when missed: "Your total never changes. Inside the loop, write total = total + hours."
- **BP3** (B8): Repeats the input and the adding until 0 is entered
  - Feedback when missed: "Your program does not keep asking until 0. Put the input and the adding inside while hours != 0:, and ask for the hours again at the end of the loop."
  - Feedback for the mistake always-true-or: "Your loop never stops. A test like hours != 0 or hours != -1 is always true, because hours can't be both at once. Write while hours != 0:."
- **BP4** (B11): Outputs the total _(follows through on BP2, BP3)_
  - Feedback when missed: "Show the total: print(total). Below the loop is best, so it shows once."

A repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on BP2.

**Marking guidance (shown with the model answer):**
- Don't penalise a missing total = 0 at the start; total = 0 inside the loop loses BP2.
- Ignore a missing int().
- The bullet says "outputs the total", so BP4 is also earned by an output inside the loop, as long as the last total shown is right (2026 scheme, decision 42).

**Model answer (Python):**

```python
total = 0
hours = int(input("Enter the hours parked (0 to stop): "))
while hours != 0:
    total = total + hours
    hours = int(input("Enter the hours parked (0 to stop): "))
print("Total hours parked:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
hours = input("Enter the hours parked (0 to stop): ")
while hours != 0
    total = total + hours
    hours = input("Enter the hours parked (0 to stop): ")
endwhile
print("Total hours parked: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `3`, `1`, `5`, `0` (then a spare `2` that mustn't be used) → prints 9
- **t2**: types `0` (then a spare `2` that mustn't be used) → prints 0
- **t3**: types `-2`, `4`, `0` (then a spare `2` that mustn't be used) → prints 2. _-2 must not stop the loop_

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 28/28 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **G1** | Rung 1 pair 1, the answer that earns BP3 | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **P1** | Rung 1 pair 1: while hours > 0 also stops on a negative number (as the bowling guidance: not accepted) | 1 1 0 1 = 3 | 1 1 0 1 = 3 | ✓ |
| **G2** | Rung 1 pair 2, the answer that earns BP2 | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **P2** | Rung 1 pair 2: total = h replaces the total instead of adding | 1 0 1 1 = 3 | 1 0 1 1 = 3 | ✓ |
| **G3** | Rung 1 pair 3, the answer that earns BP4 | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **P3** | Rung 1 pair 3: shows the last number entered (0), not the total | 1 1 1 0 = 3 | 1 1 1 0 = 3 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
hours = int(input("Enter the hours parked (0 to stop): "))
while hours != 0:
    total = total + hours
    hours = int(input("Enter the hours parked (0 to stop): "))
print("Total hours parked:", total)
```

**G1**: Rung 1 pair 1, the answer that earns BP3

```python
total = 0
hours = int(input("Hours: "))
while hours != 0:
    total = total + hours
    hours = int(input("Hours: "))
print(total)
```

**P1**: Rung 1 pair 1: while hours > 0 also stops on a negative number (as the bowling guidance: not accepted)

```python
total = 0
hours = int(input("Hours: "))
while hours > 0:
    total = total + hours
    hours = int(input("Hours: "))
print(total)
```

**G2**: Rung 1 pair 2, the answer that earns BP2

```python
total = 0
h = int(input("Hours parked: "))
while h != 0:
    total = total + h
    h = int(input("Hours parked: "))
print("Total:", total)
```

**P2**: Rung 1 pair 2: total = h replaces the total instead of adding

```python
total = 0
h = int(input("Hours parked: "))
while h != 0:
    total = h
    h = int(input("Hours parked: "))
print("Total:", total)
```

**G3**: Rung 1 pair 3, the answer that earns BP4

```python
total = 0
hours = int(input("Enter hours: "))
while hours != 0:
    total = total + hours
    hours = int(input("Enter hours: "))
print("Total hours:", total)
```

**P3**: Rung 1 pair 3: shows the last number entered (0), not the total

```python
total = 0
hours = int(input("Enter hours: "))
while hours != 0:
    total = total + hours
    hours = int(input("Enter hours: "))
print("Total hours:", hours)
```

</details>

### Variant C: Charity collection (`C1-R1C`)

> A charity adds up the money collected in its buckets.
>
> Write an algorithm that:
>
> - asks the user to enter the amount of money in a bucket, in pounds
> - adds the amount to a running total
> - repeats until end is entered
> - outputs the total amount collected.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how much money is in a bucket. Add it to a total. Keep asking until they type end. Then show the total.

#### Part 1: Bullet to code

**Bullet 1:** asks the user to enter the amount of money in a bucket, in pounds (mark point BP1)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `amount = input("Enter the amount in pounds: ")` | `amount = input("Enter the amount in pounds: ")` | **right** |  |
| `amount = int("Enter the amount in pounds: ")` | `amount = int("Enter the amount in pounds: ")` |  | This tries to turn the question's text into a number. Use input() to ask the user. |
| `input("Enter the amount in pounds: ") = amount` | `input("Enter the amount in pounds: ") = amount` |  | This is the wrong way round. The variable goes on the left of the =. |

**Bullet 2:** adds the amount to a running total (mark point BP2)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| <code>amount = input("Amount: ")<br>total = total + float(amount)</code> | <code>amount = input("Amount: ")<br>total = total + float(amount)</code> |  | Inside the loop this adds the new amount before it has been checked, so when end is typed it tries to add end. _(named mistake: adds-before-check)_ |
| `total + float(amount)` | `total + float(amount)` |  | This works out a sum but doesn't store it anywhere, so total never changes. |
| `total = float(amount)` | `total = float(amount)` |  | This replaces the total with the last bucket instead of adding to it. |
| `total = total + float(amount)` | `total = total + float(amount)` | **right** |  |

**Bullet 3:** repeats until end is entered (mark point BP3)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `while amount != "end" OR amount != ""` | `while amount != "end" or amount != "":` |  | This is always true, because amount can't be "end" and "" at once. The loop never stops. |
| `while amount != "end"` | `while amount != "end":` | **right** |  |
| <code>while amount != "end"<br>&nbsp; &nbsp; total = total + float(amount)<br>endwhile</code> | <code>while amount != "end":<br>&nbsp; &nbsp; total = total + float(amount)</code> |  | There's no input() inside the loop, so amount never changes and the loop never ends. _(named mistake: input-before-loop)_ |
| `while amount != end` | `while amount != end:` |  | Without quote marks, Python looks for a variable called end. Text needs quotes: "end". |

**Bullet 4:** outputs the total amount collected. (mark point BP4)

| Option, as shown (ERL) | Python (Show in Python) |  | Why it doesn't earn the mark |
| --- | --- | --- | --- |
| `print("Total collected in pounds: " + str(amount))` | `print("Total collected in pounds:", amount)` |  | This shows the last thing typed (end), not the total. |
| `print("Total collected in pounds: " + str(total))` | `print("Total collected in pounds:", total)` | **right** |  |
| `print(total + amount)` | `print(total + amount)` |  | amount is "end" by now, so this adds text to a number. Show total on its own. |

#### Part 2: Mark it like an examiner

**Pair 1** (mark point BP3: Repeats the input and the adding until end is entered)

Answer A (test answer P1), as shown in ERL:

```
total = 0
amount = input("Amount: ")
while amount != "end" OR amount != ""
    total = total + float(amount)
    amount = input("Amount: ")
endwhile
print(total)
```

Answer B (test answer G1):

```
total = 0
amount = input("Amount: ")
while amount != "end"
    total = total + float(amount)
    amount = input("Amount: ")
endwhile
print(total)
```

The answer that earns it: **B**. Reasons offered:
- A, because it also stops when nothing is typed.
- **(right)** B stops when end is typed. A's test amount != "end" or amount != "" is always true, so its loop never stops.
- Both earn it: they both test for "end".

**Pair 2** (mark point BP2: Adds the amount to the total (total = total + amount))

Answer A (test answer G2), as shown in ERL:

```
total = 0
money = input("Enter the amount: ")
while money != "end"
    total = total + float(money)
    money = input("Enter the amount: ")
endwhile
print("Collected: " + str(total))
```

Answer B (test answer P2):

```
total = 0
money = input("Enter the amount: ")
while money != "end"
    total + float(money)
    money = input("Enter the amount: ")
endwhile
print("Collected: " + str(total))
```

The answer that earns it: **A**. Reasons offered:
- **(right)** A stores the new total. B works out total + float(money) but never stores it, so the total stays 0.
- B, because it doesn't need total = written twice.
- Neither: float() isn't allowed in the exam.

**Pair 3** (mark point BP4: Outputs the total)

Answer A (test answer G3), as shown in ERL:

```
total = 0
amount = input("Amount in pounds: ")
while amount != "end"
    total = total + float(amount)
    amount = input("Amount in pounds: ")
endwhile
print("Total collected: " + str(total))
```

Answer B (test answer P3):

```
total = 0
amount = input("Amount in pounds: ")
while amount != "end"
    total = total + float(amount)
    amount = input("Amount in pounds: ")
endwhile
print("Total collected: " + str(amount))
```

The answer that earns it: **A**. Reasons offered:
- **(right)** A shows the total. B shows amount, which holds the last thing typed (end), not the money collected.
- B, because the question asks for the amount.
- Both earn it: they both print after the loop.

#### The rung question's mark scheme (the examiner pairs are its test answers)

- **BP1** (B1): Inputs the amount and stores it
  - Feedback when missed: "You did not ask for the amount. Write amount = input("Amount in pounds: ")."
- **BP2** (B6): Adds the amount to the total (total = total + amount)
  - Feedback when missed: "Your total never changes. Inside the loop, write total = total + float(amount)."
- **BP3** (B8): Repeats the input and the adding until end is entered
  - Feedback when missed: "Your program does not keep asking until end. Put the input and the adding inside while amount != "end":, and ask for the amount again at the end of the loop."
  - Feedback for the mistake always-true-or: "Your loop never stops. A test like amount != "end" or amount != "" is always true, because amount can't be both at once. Write while amount != "end":."
- **BP4** (B11): Outputs the total _(follows through on BP2, BP3)_
  - Feedback when missed: "Show the total: print(total). Below the loop is best, so it shows once."

A repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on BP2.

**Marking guidance (shown with the model answer):**
- Don't penalise a missing total = 0 at the start; total = 0 inside the loop loses BP2.
- Ignore a missing int().
- The bullet says "outputs the total", so BP4 is also earned by an output inside the loop, as long as the last total shown is right (2026 scheme, decision 42).

**Model answer (Python):**

```python
total = 0
amount = input("Enter the amount in the bucket in pounds (end to stop): ")
while amount != "end":
    total = total + float(amount)
    amount = input("Enter the amount in the bucket in pounds (end to stop): ")
print("Total collected in pounds:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
amount = input("Enter the amount in the bucket in pounds (end to stop): ")
while amount != "end"
    total = total + float(amount)
    amount = input("Enter the amount in the bucket in pounds (end to stop): ")
endwhile
print("Total collected in pounds: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `12.50`, `8`, `12`, `end` (then a spare `5` that mustn't be used) → prints 32.5
- **t2**: types `end` (then a spare `5` that mustn't be used) → prints 0
- **t3**: types `0`, `5`, `end` (then a spare `5` that mustn't be used) → prints 5. _0 must not stop the loop: an empty bucket is a real amount_

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 32/32 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **G1** | Rung 1 pair 1, the answer that earns BP3 | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **P1** | Rung 1 pair 1: while amount != "end" or amount != "" is always true, so the loop never stops (BP4 follows through) | 1 1 0 1 = 3 | 1 1 0 1 = 3 | ✓ |
| **G2** | Rung 1 pair 2, the answer that earns BP2 | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **P2** | Rung 1 pair 2: total + float(money) works out a sum but never stores it | 1 0 1 1 = 3 | 1 0 1 1 = 3 | ✓ |
| **G3** | Rung 1 pair 3, the answer that earns BP4 | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **P3** | Rung 1 pair 3: shows the last amount entered (end), not the total | 1 1 1 0 = 3 | 1 1 1 0 = 3 | ✓ |
| **X** | float() round the input, so Python stops on "end"; the exam ignores casting: full marks with the note (decision 34) | 1 1 1 1 = 4 | 1 1 1 1 = 4 (cast-text) | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
amount = input("Enter the amount in the bucket in pounds (end to stop): ")
while amount != "end":
    total = total + float(amount)
    amount = input("Enter the amount in the bucket in pounds (end to stop): ")
print("Total collected in pounds:", total)
```

**G1**: Rung 1 pair 1, the answer that earns BP3

```python
total = 0
amount = input("Amount: ")
while amount != "end":
    total = total + float(amount)
    amount = input("Amount: ")
print(total)
```

**P1**: Rung 1 pair 1: while amount != "end" or amount != "" is always true, so the loop never stops (BP4 follows through)

```python
total = 0
amount = input("Amount: ")
while amount != "end" or amount != "":
    total = total + float(amount)
    amount = input("Amount: ")
print(total)
```

**G2**: Rung 1 pair 2, the answer that earns BP2

```python
total = 0
money = input("Enter the amount: ")
while money != "end":
    total = total + float(money)
    money = input("Enter the amount: ")
print("Collected:", total)
```

**P2**: Rung 1 pair 2: total + float(money) works out a sum but never stores it

```python
total = 0
money = input("Enter the amount: ")
while money != "end":
    total + float(money)
    money = input("Enter the amount: ")
print("Collected:", total)
```

**G3**: Rung 1 pair 3, the answer that earns BP4

```python
total = 0
amount = input("Amount in pounds: ")
while amount != "end":
    total = total + float(amount)
    amount = input("Amount in pounds: ")
print("Total collected:", total)
```

**P3**: Rung 1 pair 3: shows the last amount entered (end), not the total

```python
total = 0
amount = input("Amount in pounds: ")
while amount != "end":
    total = total + float(amount)
    amount = input("Amount in pounds: ")
print("Total collected:", amount)
```

**X**: float() round the input, so Python stops on "end"; the exam ignores casting: full marks with the note (decision 34)

```python
total = 0
amount = float(input("Amount: "))
while amount != "end":
    total = total + amount
    amount = float(input("Amount: "))
print(total)
```

</details>

**Extra checks** (Claude's sanity checks, not the 95% gate):
- charity no float(): expected 4/4, marked 4/4 (int) ✓

## Rung 2: Put in order

_Put the lines of the answer in order._

### Variant B: Sponsored swim (`C1-R2B`)

> A sponsored swim adds up the lengths each swimmer swims.
>
> Write an algorithm that:
>
> - asks the user to enter the number of lengths a swimmer swam
> - adds the lengths to a running total
> - repeats until 0 is entered
> - outputs the total number of lengths.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how many lengths someone swam. Add it to a total. Keep asking until they type 0. Then show the total.

**Lines to put in order** (shown in ERL, one line at a time):

```
total = 0
lengths = input("Enter the lengths swum (0 to stop): ")
while lengths != 0
    total = total + lengths
    lengths = input("Enter the lengths swum (0 to stop): ")
print("Total lengths: " + str(total))
```

In Python:

```python
total = 0
lengths = int(input("Enter the lengths swum (0 to stop): "))
while lengths != 0:
    total = total + lengths
    lengths = int(input("Enter the lengths swum (0 to stop): "))
print("Total lengths:", total)
```

**Lines that aren't needed:**
- `while lengths < 0:`: this only runs while a negative number is entered; the question says repeat until 0
- `total = lengths`: this replaces the total with the last swimmer instead of adding to it

**Model answer (Python):**

```python
total = 0
lengths = int(input("Enter the lengths swum (0 to stop): "))
while lengths != 0:
    total = total + lengths
    lengths = int(input("Enter the lengths swum (0 to stop): "))
print("Total lengths:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
lengths = input("Enter the lengths swum (0 to stop): ")
while lengths != 0
    total = total + lengths
    lengths = input("Enter the lengths swum (0 to stop): ")
endwhile
print("Total lengths: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `20`, `16`, `24`, `0` (then a spare `10` that mustn't be used) → prints 60
- **t2**: types `0` (then a spare `10` that mustn't be used) → prints 0

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 4/4 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
lengths = int(input("Enter the lengths swum (0 to stop): "))
while lengths != 0:
    total = total + lengths
    lengths = int(input("Enter the lengths swum (0 to stop): "))
print("Total lengths:", total)
```

</details>

### Variant C: Bake sale (`C1-R2C`)

> A bake sale adds up the money taken for the cakes it sells.
>
> Write an algorithm that:
>
> - asks the user to enter the price of a cake sold
> - adds the price to a running total
> - repeats until stop is entered
> - outputs the total money taken.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask for the price of a cake that was sold. Add it to a total. Keep asking until they type stop. Then show the total.

**Lines to put in order** (shown in ERL, one line at a time):

```
total = 0
price = input("Enter the price of the cake (stop to finish): ")
while price != "stop"
    total = total + float(price)
    price = input("Enter the price of the cake (stop to finish): ")
print("Money taken: " + str(total))
```

In Python:

```python
total = 0
price = input("Enter the price of the cake (stop to finish): ")
while price != "stop":
    total = total + float(price)
    price = input("Enter the price of the cake (stop to finish): ")
print("Money taken:", total)
```

**Lines that aren't needed:**
- `while price == "stop":`: this is the wrong way round: the loop would only run while stop is typed
- `print(total + float(price))`: this shows a sum but never changes total

**Model answer (Python):**

```python
total = 0
price = input("Enter the price of the cake (stop to finish): ")
while price != "stop":
    total = total + float(price)
    price = input("Enter the price of the cake (stop to finish): ")
print("Money taken:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
price = input("Enter the price of the cake (stop to finish): ")
while price != "stop"
    total = total + float(price)
    price = input("Enter the price of the cake (stop to finish): ")
endwhile
print("Money taken: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `1.50`, `2`, `0.50`, `stop` (then a spare `3` that mustn't be used) → prints 4
- **t2**: types `stop` (then a spare `3` that mustn't be used) → prints 0

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 8/8 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **X** | float() round the input, so Python stops on "stop"; the exam ignores casting: full marks with the note (decision 34) | 1 1 1 1 = 4 | 1 1 1 1 = 4 (cast-text) | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
price = input("Enter the price of the cake (stop to finish): ")
while price != "stop":
    total = total + float(price)
    price = input("Enter the price of the cake (stop to finish): ")
print("Money taken:", total)
```

**X**: float() round the input, so Python stops on "stop"; the exam ignores casting: full marks with the note (decision 34)

```python
total = 0
price = float(input("Price: "))
while price != "stop":
    total = total + price
    price = float(input("Price: "))
print("Money taken:", total)
```

</details>

## Rung 3: Fill the gaps

_Complete the program._

### Variant B: Paper round (`C1-R3B`)

> A paper round pays a different amount each week. A program adds up what has been earned.
>
> Write an algorithm that:
>
> - asks the user to enter a week's pay in pounds
> - adds the pay to a running total
> - repeats until 0 is entered
> - outputs the total earned.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how much was paid for a week. Add it to a total. Keep asking until they type 0. Then show the total.

The program with its gaps, as shown (ERL; "Show in Python" switches):

```
total = ____
pay = input("Enter this week's pay in pounds (0 to stop): ")
while pay ____ 0
    total = ____
    pay = ____
endwhile
print("Total earned in pounds: " + str(____))
```

In Python:

```python
total = ____
pay = float(input("Enter this week's pay in pounds (0 to stop): "))
while pay ____ 0:
    total = ____
    pay = ____
print("Total earned in pounds:", ____)
```

| Gap | Accepted | Show answer puts in |
| --- | --- | --- |
| Gap 1 | `0` | `0` |
| Gap 2 | `!=` | `!=` |
| Gap 3 | `total + pay`, `pay + total` | `total + pay` |
| Gap 4 | pattern `^((int|float)\()?input\(.*\)\)?$` | `float(input("Enter this week's pay in pounds (0 to stop): "))` |
| Gap 5 | `total` | `total` |

A mark per gap, and one for the completed program working on t1 and t2.

**Model answer (Python):**

```python
total = 0
pay = float(input("Enter this week's pay in pounds (0 to stop): "))
while pay != 0:
    total = total + pay
    pay = float(input("Enter this week's pay in pounds (0 to stop): "))
print("Total earned in pounds:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
pay = input("Enter this week's pay in pounds (0 to stop): ")
while pay != 0
    total = total + pay
    pay = input("Enter this week's pay in pounds (0 to stop): ")
endwhile
print("Total earned in pounds: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `12.50`, `15`, `10`, `0` (then a spare `8` that mustn't be used) → prints 37.5
- **t2**: types `0` (then a spare `8` that mustn't be used) → prints 0

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 4/4 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
pay = float(input("Enter this week's pay in pounds (0 to stop): "))
while pay != 0:
    total = total + pay
    pay = float(input("Enter this week's pay in pounds (0 to stop): "))
print("Total earned in pounds:", total)
```

</details>

### Variant C: Recycling drive (`C1-R3C`)

> A school recycling drive weighs the cans each class collects. A class that collects nothing still enters 0.
>
> Write an algorithm that:
>
> - asks the user to enter the kg of cans a class collected
> - adds the kg to a running total
> - repeats until -1 is entered
> - outputs the total kg collected.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how many kg of cans a class collected. Add it to a total. Keep asking until they type -1 (0 is a real amount here). Then show the total.

The program with its gaps, as shown (ERL; "Show in Python" switches):

```
total = 0
kg = input("Enter the kg of cans collected (-1 to stop): ")
while kg ____ ____
    total = ____
    kg = ____
endwhile
print("Total kg collected: " + str(____))
```

In Python:

```python
total = 0
kg = int(input("Enter the kg of cans collected (-1 to stop): "))
while kg ____ ____:
    total = ____
    kg = ____
print("Total kg collected:", ____)
```

| Gap | Accepted | Show answer puts in |
| --- | --- | --- |
| Gap 1 | `!=` | `!=` |
| Gap 2 | `-1` | `-1` |
| Gap 3 | `total + kg`, `kg + total` | `total + kg` |
| Gap 4 | pattern `^((int|float)\()?input\(.*\)\)?$` | `int(input("Enter the kg of cans collected (-1 to stop): "))` |
| Gap 5 | `total` | `total` |

A mark per gap, and one for the completed program working on t1 and t2.

**Model answer (Python):**

```python
total = 0
kg = int(input("Enter the kg of cans collected (-1 to stop): "))
while kg != -1:
    total = total + kg
    kg = int(input("Enter the kg of cans collected (-1 to stop): "))
print("Total kg collected:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
kg = input("Enter the kg of cans collected (-1 to stop): ")
while kg != -1
    total = total + kg
    kg = input("Enter the kg of cans collected (-1 to stop): ")
endwhile
print("Total kg collected: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `4`, `0`, `6`, `-1` (then a spare `3` that mustn't be used) → prints 10. _0 must not stop the loop_
- **t2**: types `-1` (then a spare `3` that mustn't be used) → prints 0

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 4/4 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
kg = int(input("Enter the kg of cans collected (-1 to stop): "))
while kg != -1:
    total = total + kg
    kg = int(input("Enter the kg of cans collected (-1 to stop): "))
print("Total kg collected:", total)
```

</details>

## Rung 4: One bullet at a time

_Build the answer one step at a time. You can run your code._

### Variant B: Running club (`C1-R4B`)

> A running club adds up the distance its members run in a week.
>
> Write an algorithm that:
>
> - asks the user to enter the distance a member ran, in km
> - adds the distance to a running total
> - repeats until 0 is entered
> - outputs the total distance.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how far someone ran, in km. Add it to a total. Keep asking until they type 0. Then show the total.

**Steps** (one editor, Run allowed; Next or Show answer puts each step's code in):

**Step 1: Ask for the distance and store it** (checked by `input_stored`)

```python
km = float(input("Enter the distance run in km (0 to stop): "))
```

**Step 2: Add the distance to total** (checked by `accumulates`)

```python
total = 0
km = float(input("Enter the distance run in km (0 to stop): "))
total = total + km
```

**Step 3: Make steps 1–2 repeat until 0 is entered** (checked by `finishes_on_stop` on t1)

```python
total = 0
km = float(input("Enter the distance run in km (0 to stop): "))
while km != 0:
    total = total + km
    km = float(input("Enter the distance run in km (0 to stop): "))
```

**Step 4: Show the total after the loop** (checked by `prints_result` on t1)

```python
total = 0
km = float(input("Enter the distance run in km (0 to stop): "))
while km != 0:
    total = total + km
    km = float(input("Enter the distance run in km (0 to stop): "))
print("Total distance in km:", total)
```

#### The question's mark scheme

- **BP1** (B1): Inputs the distance and stores it
  - Feedback when missed: "You did not ask for the distance. Write km = float(input("Distance in km: "))."
- **BP2** (B6): Adds the distance to the total (total = total + km)
  - Feedback when missed: "Your total never changes. Inside the loop, write total = total + km."
- **BP3** (B8): Repeats the input and the adding until 0 is entered
  - Feedback when missed: "Your program does not keep asking until 0. Put the input and the adding inside while km != 0:, and ask for the distance again at the end of the loop."
  - Feedback for the mistake always-true-or: "Your loop never stops. A test like km != 0 or km != -1 is always true, because km can't be both at once. Write while km != 0:."
- **BP4** (B11): Outputs the total _(follows through on BP2, BP3)_
  - Feedback when missed: "Show the total: print(total). Below the loop is best, so it shows once."

A repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on BP2.

**Marking guidance (shown with the model answer):**
- Don't penalise a missing total = 0 at the start; total = 0 inside the loop loses BP2.
- Ignore a missing int().
- The bullet says "outputs the total", so BP4 is also earned by an output inside the loop, as long as the last total shown is right (2026 scheme, decision 42).

**Model answer (Python):**

```python
total = 0
km = float(input("Enter the distance run in km (0 to stop): "))
while km != 0:
    total = total + km
    km = float(input("Enter the distance run in km (0 to stop): "))
print("Total distance in km:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
km = input("Enter the distance run in km (0 to stop): ")
while km != 0
    total = total + km
    km = input("Enter the distance run in km (0 to stop): ")
endwhile
print("Total distance in km: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `5`, `3.5`, `8`, `0` (then a spare `2` that mustn't be used) → prints 16.5
- **t2**: types `0` (then a spare `2` that mustn't be used) → prints 0

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 8/8 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **F1** | total = 0 inside the loop: only the last distance is kept | 1 0 1 1 = 3 | 1 0 1 1 = 3 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
km = float(input("Enter the distance run in km (0 to stop): "))
while km != 0:
    total = total + km
    km = float(input("Enter the distance run in km (0 to stop): "))
print("Total distance in km:", total)
```

**F1**: total = 0 inside the loop: only the last distance is kept

```python
km = float(input("Km: "))
while km != 0:
    total = 0
    total = total + km
    km = float(input("Km: "))
print(total)
```

</details>

### Variant C: School library (`C1-R4C`)

> A school library counts the books returned by each class.
>
> Write an algorithm that:
>
> - asks the user to enter the number of books a class returned
> - adds the number to a running total
> - repeats until done is entered
> - outputs the total number of books returned.
>
> [4]

Answer-format line: _Write an algorithm: code, pseudocode or a flowchart all get marks on paper. In Exam Mode you answer in Python._

**Say it simply:** Ask how many books a class gave back. Add it to a total. Keep asking until they type done. Then show the total.

**Steps** (one editor, Run allowed; Next or Show answer puts each step's code in):

**Step 1: Ask for the books returned and store them** (checked by `input_stored`)

```python
books = input("Enter the books returned (done to stop): ")
```

**Step 2: Add the books returned to total** (checked by `accumulates`)

```python
total = 0
books = input("Enter the books returned (done to stop): ")
total = total + int(books)
```

**Step 3: Make steps 1–2 repeat until done is entered** (checked by `finishes_on_stop` on t1)

```python
total = 0
books = input("Enter the books returned (done to stop): ")
while books != "done":
    total = total + int(books)
    books = input("Enter the books returned (done to stop): ")
```

**Step 4: Show the total after the loop** (checked by `prints_result` on t1)

```python
total = 0
books = input("Enter the books returned (done to stop): ")
while books != "done":
    total = total + int(books)
    books = input("Enter the books returned (done to stop): ")
print("Books returned:", total)
```

#### The question's mark scheme

- **BP1** (B1): Inputs the books returned and stores it
  - Feedback when missed: "You did not ask for the books returned. Write books = input("Books returned: ")."
- **BP2** (B6): Adds the books returned to the total (total = total + books)
  - Feedback when missed: "Your total never changes. Inside the loop, write total = total + int(books)."
- **BP3** (B8): Repeats the input and the adding until done is entered
  - Feedback when missed: "Your program does not keep asking until done. Put the input and the adding inside while books != "done":, and ask for the books returned again at the end of the loop."
  - Feedback for the mistake always-true-or: "Your loop never stops. A test like books != "done" or books != "" is always true, because books can't be both at once. Write while books != "done":."
- **BP4** (B11): Outputs the total _(follows through on BP2, BP3)_
  - Feedback when missed: "Show the total: print(total). Below the loop is best, so it shows once."

A repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on BP2.

**Marking guidance (shown with the model answer):**
- Don't penalise a missing total = 0 at the start; total = 0 inside the loop loses BP2.
- Ignore a missing int().
- The bullet says "outputs the total", so BP4 is also earned by an output inside the loop, as long as the last total shown is right (2026 scheme, decision 42).

**Model answer (Python):**

```python
total = 0
books = input("Enter the books returned (done to stop): ")
while books != "done":
    total = total + int(books)
    books = input("Enter the books returned (done to stop): ")
print("Books returned:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
books = input("Enter the books returned (done to stop): ")
while books != "done"
    total = total + int(books)
    books = input("Enter the books returned (done to stop): ")
endwhile
print("Books returned: " + str(total))
```

**Tests the marker runs:**
- **t1**: types `3`, `0`, `7`, `done` (then a spare `2` that mustn't be used) → prints 10. _0 must not stop the loop_
- **t2**: types `done` (then a spare `2` that mustn't be used) → prints 0

**Test answers** (marks in the order BP1, BP2, BP3, BP4). Marker agreement: 12/12 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 = 4 | 1 1 1 1 = 4 | ✓ |
| **F1** | while books != done: done without quote marks (penalised once, on BP2) | 1 0 1 1 = 3 | 1 0 1 1 = 3 (quotes-fixed) | ✓ |
| **X** | int() round the input, so Python stops on "done"; the exam ignores casting: full marks with the note (decision 34) | 1 1 1 1 = 4 | 1 1 1 1 = 4 (cast-text) | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
books = input("Enter the books returned (done to stop): ")
while books != "done":
    total = total + int(books)
    books = input("Enter the books returned (done to stop): ")
print("Books returned:", total)
```

**F1**: while books != done: done without quote marks (penalised once, on BP2)

```python
total = 0
books = input("Books: ")
while books != done:
    total = total + int(books)
    books = input("Books: ")
print(total)
```

**X**: int() round the input, so Python stops on "done"; the exam ignores casting: full marks with the note (decision 34)

```python
total = 0
books = int(input("Books returned: "))
while books != "done":
    total = total + books
    books = int(input("Books returned: "))
print("Books returned:", total)
```

</details>

## Rung 5: Full question

_Exam-style, marked point by point. No Run button._

### Concert tickets (`C1-Q3`)

> A concert has 300 tickets. A program sells them to customers.
>
> Write a program that:
>
> - repeatedly takes as input how many tickets a customer wants
> - if there are enough tickets left, takes that number away from the tickets left and outputs the number of tickets left
> - otherwise outputs Not enough tickets
> - repeats until there are no tickets left.
>
> _You must use either: OCR Exam Reference Language, or a high-level programming language that you have studied._
>
> [6]

Answer-format line: _Code only: pseudocode in English or a flowchart gets no marks here._

**Say it simply:** Start with 300 tickets. Keep asking how many tickets a customer wants. If there are enough, take them away and show how many are left. If not, show Not enough tickets. Stop when there are none left.

#### Mark scheme

- **MP1** (B1): Takes as input how many tickets the customer wants, inside the loop
  - Feedback when missed: "Ask for the number of tickets inside the loop, so each customer is asked: wanted = int(input("How many tickets? "))."
- **MP2** (B2): Checks there are enough tickets left (wanted <= tickets) _(follows through on MP1)_
  - Feedback when missed: "Check there are enough tickets before selling them: if wanted <= tickets:. A customer who wants exactly the tickets left must get them."
- **MP3** (B6): Takes the number wanted away from the tickets left, only when there are enough
  - Feedback when missed: "Inside the if, write tickets = tickets - wanted, and set tickets = 300 once, before the loop (not inside it)."
- **MP4** (B11): Outputs the number of tickets left after each sale _(follows through on MP1, MP2, MP3)_
  - Feedback when missed: "After taking the tickets away, show how many are left: print("Tickets left:", tickets)."
- **MP5** (B2): Outputs Not enough tickets when there aren't enough
  - Feedback when missed: "When there aren't enough tickets, show the message: add else: print("Not enough tickets")."
- **MP6** (B8): Repeats until there are no tickets left _(follows through on MP1, MP2, MP3)_
  - Feedback when missed: "Keep selling until the tickets run out: while tickets > 0:, with the input inside the loop."

A repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on MP2.

**Marking guidance (shown with the model answer):**
- Accept wanted <= tickets or tickets >= wanted.
- tickets = 300 inside the loop (2025 6(e)) loses MP3 only: MP4 and MP6 follow through.
- A wrong check (< for <=) loses MP2 only: MP4 and MP6 follow through.
- while tickets != 0 is fine.
- Missing int(): no marks lost; add the note.
- Asking only once, before the loop, loses MP1 only: MP2, MP4 and MP6 follow through.
- while tickets >= 0 loses MP6 (the loop doesn't stop when the tickets run out).

**Model answer (Python):**

```python
tickets = 300
while tickets > 0:
    wanted = int(input("How many tickets do you want? "))
    if wanted <= tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
    else:
        print("Not enough tickets")
```

**Model answer (OCR Exam Reference Language):**

```
tickets = 300
while tickets > 0
    wanted = input("How many tickets do you want? ")
    if wanted <= tickets then
        tickets = tickets - wanted
        print("Tickets left: " + str(tickets))
    else
        print("Not enough tickets")
    endif
endwhile
```

**Tests the marker runs:**
- **t1**: types `100`, `150`, `60`, `50` (then a spare `1` that mustn't be used) → shows "Not enough tickets"; prints 200, 50, 0. _60 is more than the 50 left_
- **t2**: types `300` (then a spare `1` that mustn't be used) → prints 0
- **exact**: types `250`, `50` (then a spare `0` that mustn't be used) → doesn't show "Not enough"; prints 50, 0. _wanting exactly the tickets left must be allowed_
- **over**: types `301`, `300` (then a spare `1` that mustn't be used) → shows "Not enough tickets"; prints 0. _301 is refused, then all 300 are sold_

**Test answers** (marks in the order MP1, MP2, MP3, MP4, MP5, MP6). Marker agreement: 54/54 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 1 1 = 6 | 1 1 1 1 1 1 = 6 | ✓ |
| **E** | Blank, apart from the starting number | 0 0 0 0 0 0 = 0 | 0 0 0 0 0 0 = 0 | ✓ |
| **R** | tickets = 300 inside the loop (2025 6(e)): the tickets never go down for long _(mistake: reset-in-loop)_ | 1 1 0 1 1 1 = 5 | 1 1 0 1 1 1 = 5 | ✓ |
| **L** | wanted < tickets: a customer who wants exactly the tickets left is refused | 1 0 1 1 1 1 = 5 | 1 0 1 1 1 1 = 5 | ✓ |
| **N** | No message when there aren't enough tickets | 1 1 1 1 0 1 = 5 | 1 1 1 1 0 1 = 5 | ✓ |
| **A** | Shows the tickets left once, after the loop, not after each sale | 1 1 1 0 1 1 = 5 | 1 1 1 0 1 1 = 5 | ✓ |
| **U** | Takes the tickets away every time, even when there aren't enough | 1 1 0 1 1 1 = 5 | 1 1 0 1 1 1 = 5 | ✓ |
| **O** | Asks once, before the loop, so a customer is never asked again: loses MP1 only (MP2, MP4 and MP6 follow through; the check, the subtraction, both outputs and the loop test are right) | 0 1 1 1 1 1 = 5 | 0 1 1 1 1 1 = 5 | ✓ |
| **G** | while tickets >= 0: the loop doesn't stop when the tickets run out, so it loses MP6 only | 1 1 1 1 1 0 = 5 | 1 1 1 1 1 0 = 5 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
tickets = 300
while tickets > 0:
    wanted = int(input("How many tickets do you want? "))
    if wanted <= tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
    else:
        print("Not enough tickets")
```

**E**: Blank, apart from the starting number

```python
tickets = 300
```

**R**: tickets = 300 inside the loop (2025 6(e)): the tickets never go down for long

```python
tickets = 300
while tickets > 0:
    tickets = 300
    wanted = int(input("How many tickets? "))
    if wanted <= tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
    else:
        print("Not enough tickets")
```

**L**: wanted < tickets: a customer who wants exactly the tickets left is refused

```python
tickets = 300
while tickets > 0:
    wanted = int(input("How many tickets? "))
    if wanted < tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
    else:
        print("Not enough tickets")
```

**N**: No message when there aren't enough tickets

```python
tickets = 300
while tickets > 0:
    wanted = int(input("How many tickets? "))
    if wanted <= tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
```

**A**: Shows the tickets left once, after the loop, not after each sale

```python
tickets = 300
while tickets > 0:
    wanted = int(input("How many tickets? "))
    if wanted <= tickets:
        tickets = tickets - wanted
    else:
        print("Not enough tickets")
print("Tickets left:", tickets)
```

**U**: Takes the tickets away every time, even when there aren't enough

```python
tickets = 300
while tickets > 0:
    wanted = int(input("How many tickets? "))
    if wanted > tickets:
        print("Not enough tickets")
    tickets = tickets - wanted
    print("Tickets left:", tickets)
```

**O**: Asks once, before the loop, so a customer is never asked again: loses MP1 only (MP2, MP4 and MP6 follow through; the check, the subtraction, both outputs and the loop test are right)

```python
tickets = 300
wanted = int(input("How many tickets? "))
while tickets > 0:
    if wanted <= tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
    else:
        print("Not enough tickets")
```

**G**: while tickets >= 0: the loop doesn't stop when the tickets run out, so it loses MP6 only

```python
tickets = 300
while tickets >= 0:
    wanted = int(input("How many tickets? "))
    if wanted <= tickets:
        tickets = tickets - wanted
        print("Tickets left:", tickets)
    else:
        print("Not enough tickets")
```

</details>

**Extra checks** (Claude's sanity checks, not the 95% gate):
- concert while != 0 and tickets >= wanted: expected 6/6, marked 6/6 ✓
- concert no int(): expected 6/6, marked 6/6 (int) ✓

### Mini golf round (`C1-Q4`)

> A mini golf app adds up a player's strokes. The strokes for a hole are valid if they are from 1 to 7 inclusive. Any other number ends the round.
>
> Write a program that:
>
> - takes the number of strokes for a hole as input
> - while the number is valid, adds it to a total and takes the next number as input
> - does not add the number that is not valid
> - outputs the total number of strokes.
>
> _You must use either: OCR Exam Reference Language, or a high-level programming language that you have studied._
>
> [6]

Answer-format line: _Code only: pseudocode in English or a flowchart gets no marks here._

**Say it simply:** Keep asking for strokes. Add each number from 1 to 7 to a total. Stop at any other number, without adding it. Show the total.

#### Mark scheme

- **MP1** (B1): Takes the number as input and stores it
  - Feedback when missed: "Store the number typed in: strokes = int(input("Strokes: "))."
- **MP2** (B8): A loop with the input inside it
  - Feedback when missed: "Ask for the next number inside the loop, so the loop can end."
- **MP3** (B3): Loops while the number is from 1 to 7 inclusive, with the variable written both times _(follows through on MP2; lost for the named mistake missing-variable)_
  - Feedback when missed: "Keep going while the number is in range, both ends included: while strokes >= 1 and strokes <= 7:."
  - Feedback for the mistake missing-variable: "Write the variable on both sides of and: strokes >= 1 and strokes <= 7."
  - Feedback for the mistake and-or-swapped: "With or here, every number passes, so the loop never ends. Use and: both tests must be true."
- **MP4** (B6): Adds to the total only when the number is valid
  - Feedback when missed: "Add the number before asking for the next one, so a number that isn't valid is never added."
- **MP5** (B6): Sets the total to 0 before the loop
  - Feedback when missed: "Set total = 0 once, before the loop."
- **MP6** (B11): Outputs the total _(follows through on MP2, MP3, MP4, MP5)_
  - Feedback when missed: "Show the total: print("Total strokes:", total)."

A repaired slip (missing quotes, a missing colon, = for ==, => for >=) is penalised once, on MP3.

**Marking guidance (shown with the model answer):**
- while 1 <= strokes <= 7:, and while True with if strokes < 1 or strokes > 7: break, are fine.
- The total shown inside the loop is accepted (the bullet only says outputs).
- Missing int(): no marks lost; add the note.

**Model answer (Python):**

```python
total = 0
strokes = int(input("Strokes: "))
while strokes >= 1 and strokes <= 7:
    total = total + strokes
    strokes = int(input("Strokes: "))
print("Total strokes:", total)
```

**Model answer (OCR Exam Reference Language):**

```
total = 0
strokes = input("Strokes: ")
while strokes >= 1 AND strokes <= 7
    total = total + strokes
    strokes = input("Strokes: ")
endwhile
print("Total strokes: " + str(total))
```

**Tests the marker runs:**
- **low**: types `1`, `7`, `4`, `0` (then a spare `3` that mustn't be used) → prints 12. _1 and 7 count; 0 ends the round_
- **high**: types `7`, `1`, `8` (then a spare `3` that mustn't be used) → prints 8. _8 ends the round and isn't added_
- **first**: types `9` (then a spare `3` that mustn't be used) → prints 0. _the first number isn't valid_

**Test answers** (marks in the order MP1, MP2, MP3, MP4, MP5, MP6). Marker agreement: 66/66 mark points.

| Answer | What it is | Examiner's marks | Marker's marks | Same? |
| --- | --- | --- | --- | --- |
| **M** | Model answer | 1 1 1 1 1 1 = 6 | 1 1 1 1 1 1 = 6 | ✓ |
| **E** | Blank | 0 0 0 0 0 0 = 0 | 0 0 0 0 0 0 = 0 | ✓ |
| **A** | Correct, written differently: while True with break | 1 1 1 1 1 1 = 6 | 1 1 1 1 1 1 = 6 | ✓ |
| **C** | Correct: a chained comparison | 1 1 1 1 1 1 = 6 | 1 1 1 1 1 1 = 6 | ✓ |
| **L** | Only the bottom of the range checked _(mistake: one-bound)_ | 1 1 0 1 1 1 = 5 | 1 1 0 1 1 1 = 5 | ✓ |
| **H** | Only the top of the range checked _(mistake: one-bound)_ | 1 1 0 1 1 1 = 5 | 1 1 0 1 1 1 = 5 | ✓ |
| **B** | Adds the number before checking it _(mistake: adds-before-check)_ | 1 1 1 0 1 1 = 5 | 1 1 1 0 1 1 = 5 | ✓ |
| **O** | or instead of and: the loop never ends _(mistake: and-or-swapped)_ | 1 1 0 1 1 1 = 5 | 1 1 0 1 1 1 = 5 | ✓ |
| **I** | Input only before the loop _(mistake: input-before-loop)_ | 1 0 1 1 1 1 = 5 | 1 0 1 1 1 1 = 5 | ✓ |
| **X** | 1 and 7 shut out _(mistake: bounds-exclusive)_ | 1 1 0 1 1 1 = 5 | 1 1 0 1 1 1 = 5 | ✓ |
| **Z** | total set to 0 again inside the loop _(mistake: reset-in-loop)_ | 1 1 1 1 0 1 = 5 | 1 1 1 1 0 1 = 5 | ✓ |

<details><summary>The test answers' code</summary>

**M**: Model answer

```python
total = 0
strokes = int(input("Strokes: "))
while strokes >= 1 and strokes <= 7:
    total = total + strokes
    strokes = int(input("Strokes: "))
print("Total strokes:", total)
```

**E**: Blank

```python

```

**A**: Correct, written differently: while True with break

```python
total = 0
while True:
    s = int(input())
    if s < 1 or s > 7:
        break
    total += s
print("Total:", total)
```

**C**: Correct: a chained comparison

```python
total = 0
s = int(input())
while 1 <= s <= 7:
    total = total + s
    s = int(input())
print(total)
```

**L**: Only the bottom of the range checked

```python
total = 0
s = int(input())
while s >= 1:
    total = total + s
    s = int(input())
print(total)
```

**H**: Only the top of the range checked

```python
total = 0
s = int(input())
while s <= 7:
    total = total + s
    s = int(input())
print(total)
```

**B**: Adds the number before checking it

```python
total = 0
while True:
    s = int(input())
    total = total + s
    if s < 1 or s > 7:
        break
print(total)
```

**O**: or instead of and: the loop never ends

```python
total = 0
s = int(input())
while s >= 1 or s <= 7:
    total = total + s
    s = int(input())
print(total)
```

**I**: Input only before the loop

```python
total = 0
s = int(input())
while s >= 1 and s <= 7:
    total = total + s
print(total)
```

**X**: 1 and 7 shut out

```python
total = 0
s = int(input())
while s > 1 and s < 7:
    total = total + s
    s = int(input())
print(total)
```

**Z**: total set to 0 again inside the loop

```python
total = 0
s = int(input())
while s >= 1 and s <= 7:
    total = 0
    total = total + s
    s = int(input())
print(total)
```

</details>
