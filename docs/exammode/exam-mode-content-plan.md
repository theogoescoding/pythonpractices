# Exam Mode content plan: all packs (decision 32)

This is the brief for every pack still to write: 17 block packs (B1–B17) and 7 more combination packs (C2–C8), plus variants for C1. Claude Code drafts each pack from this brief, the blocks in `exam-mode.json` and the C1 pack, then runs the marker gate and writes a review doc for Theo. **Nothing goes live until Theo has approved the pack.**

The rung 5 questions below are written in full, because the exam wording is the part that matters most. Rungs 1–4 are described by what they must practise. Claude Code drafts them.

---

## Rules for every pack

### Wording (OCR style, never OCR's own questions)
- **Original questions only.** No OCR text, numbers or contexts copied (decision 4). Contexts are everyday places, businesses and school life (decision 4). A context is used once per pack and not in C1 (gaming café, tuck shop, football club, playlist, bowling, quiz).
- **Stems** set the scene in one or two sentences, then "Write a program that:" or "Write program code that:" (or "Write the function …" or "Complete the algorithm …"), then bullets. Use OCR's verbs: *take … as input*, *store … in the variable …*, *output*, *calculate*, *repeat until*, *return*. Give identifiers in `code font` when the mark scheme depends on them, as OCR does.
- **Riders** as OCR uses them, where they fit: "You must use either OCR Exam Reference Language or a high-level programming language you have studied." Add "You do not need to validate the input." only when validation isn't being tested.
- **Plain language** in feedback (Theo's rule): short sentences, say what's wrong and exactly what to write to get the mark.

### Mark schemes (OCR conventions, already in the marker)
- One mark point per bullet idea, written like OCR's ("Inputs and stores …", "…correctly checks …", "…outputs … in an appropriate message").
- Follow-through where OCR would give it, so one mistake loses one mark, not two (decision 21).
- Ignore missing `int()` on input, but add the note (decision 3). `=` for `==` and missing quotes round a text value are penalised once per answer.
- Inclusive ranges: the boundary values themselves must work. Test them both.
- Strict when unsure: send it to "check yourself", don't award it (decision 5).
- **Given identifiers must be used.** Renaming one loses the mark that names it (ER 2024).

### Every question needs
- A model answer in Python and in ERL.
- Tests, and at least **5 test answers with known marks**:
  - one full-marks answer
  - one blank or near-blank answer
  - one answer for each named mistake listed for that block below
- The marker must agree on **≥95% of mark points** across the test answers (decision 5), and on every full-marks answer.
- A "say it simply" version (rungs 1–3).

### Variants (decision 32)
- **Rungs 1–4:** 3 variants each (A, B, C): same blocks and the same skills, a different context and different numbers. A student gets A first, B when they redo the rung, then C, then A again.
- **Rung 5:** a pool of 3–4 full questions (below). Each visit shows the questions the student has seen least.
- **C1** gets B and C variants for rungs 1–4, plus the new rung 5 question below.

### Block pack rungs (new structure, decision 32)

| Rung | Block pack | Combination pack (as C1) |
| --- | --- | --- |
| 1 | **Spot it:** Bullet to code (3 bullets) + Mark it like an examiner (2 pairs) | Bullet to code + Mark it like an examiner |
| 2 | **Read the ERL:** 3 items: 2 multiple choice ("What does this output?" / "What does line 3 do?"), 1 typed "predict the output" | Parsons |
| 3 | **Complete:** an ERL algorithm with 3–5 gaps, OCR "complete the algorithm" style | Fill the gaps |
| 4 | **Fix:** code with 1 error (variant C: 2 errors); give the line number and write the corrected line | Steps with Run |
| 5 | **Write:** full questions, no Run | Full questions, no Run |

Wrong options in rung 1 and rung 2, the errors in rung 4 and the gaps in rung 3 come from the **named mistakes** for that block. Use every named mistake at least once across the pack.

---

## Block packs

Each pack is listed with its display title (approved, decision 23), the mistakes to build rungs 1–4 around, and the rung 5 questions.

### B1 Store what the user types
- **Mistakes to use:** assignment the wrong way round (`input("…") = age`), quotes round the variable name, printing instead of storing, changing a given identifier (`member num` for `memberNum`), `input` as a variable name.
- **Read:** which variable holds the answer; what happens if the prompt is printed but not stored.
- **Rung 5:**
  1. **Gym sign-in (2 marks).** A gym's sign-in screen asks for a member's name and their membership number. Write program code that: takes the member's name as input and stores it in the variable `memberName`; takes the membership number as input and stores it in the variable `memberNum`. *MPs: name input stored in `memberName`; number input stored in `memberNum`.*
  2. **Train journey (3 marks).** A train app asks for the station a journey starts at and the station it ends at. Write a program that: takes both stations as input and stores them in two separate variables; outputs both stations in one message, for example `Leeds to York`. *MPs: start input and stored; end input and stored in a different variable; output of both with "to" between.*
  3. **Postcode (2 marks).** Write program code that shows the prompt `Enter your postcode: ` and stores what the user types in the variable `postcode`. *MPs: prompt shown in the input; stored in `postcode`.*

### B2 Choose between two things
- **Mistakes to use:** comparing with a word with no quotes (`== van`), `=` for `==`, both outputs printed (no `else`), the comparison the wrong way round (`<` for `>=`).
- **Read:** which branch runs for a given value; output for a value on the boundary.
- **Rung 5:**
  1. **Car wash (3 marks).** A car wash charges £8 for a car and £12 for a van. Write a program that: takes the vehicle type as input (`car` or `van`); outputs the price for that vehicle. You do not need to validate the input. *MPs (OCR's "checks / correct if true / correct if false"): checks the vehicle type that was input; outputs 8 for a car; outputs 12 for a van.*
  2. **Test result (3 marks).** The pass mark for a test is 40. Write a program that: takes a mark as input; outputs `Pass` if the mark is 40 or more; outputs `Fail` otherwise. *MPs: input; check uses 40 as a pass (test 40, 39); both outputs correct. 40 must pass.*
  3. **Matching codes (2 marks).** The variables `code1` and `code2` already hold two codes. Write program code that outputs `Match` if they are the same and `No match` if they are not. *MPs: compares `code1` with `code2`; both outputs correct. Given setup code supplies the variables.*

### B3 Check two things at once
- **Mistakes to use (ER 2024 and 2025):** `age >= 13 and <= 19` (variable not repeated), `day == "Sat" or "Sun"`, `>`/`<` shutting out the boundaries, `=>` for `>=`, outputs swapped when testing for invalid with `or`.
- **Read:** which of 4 inputs gives "OK"; output at each boundary.
- **Rung 5:**
  1. **Ride height (4 marks).** A ride is only open to people from 120 cm to 200 cm tall inclusive. Write a program that: takes a height as input; outputs `Ride` if the height is allowed; outputs `Sorry` if it is not. *MPs: input; checks the lower bound (>= 120); checks the upper bound (<= 200) with the variable in both comparisons; correct output for both outcomes. Tests: 119, 120, 200, 201, 150.*
  2. **Free weekend (3 marks).** A museum is free on `Sat` or `Sun` and costs £5 on other days. Write a program that takes the day as input and outputs `Free` or `£5`. *MPs: input; checks both days, comparing the variable each time; both outputs.*
  3. **Member discount (4 marks).** A shop gives a discount only when the customer is a member and spends more than £50. Write a program that: takes as input whether the customer is a member (`yes` or `no`) and how much they spend; outputs `Discount` if both are true, otherwise `No discount`. *MPs: both inputs stored separately; checks member; checks spend > 50 (50 gets no discount) joined with and; correct outputs.*
  4. **Valid score (3 marks).** A judge's score must be between 1 and 10 inclusive. Write a program that takes a score as input and outputs `Invalid` if it is less than 1 or greater than 10. *MPs: input; checks both out-of-range conditions with or (or a not-in-range check); outputs Invalid only for those (1 and 10 are valid).*

### B4 Repeat a set number of times
- **Mistakes to use:** input before the loop only, so the same value is used each time (2022 4(c)); a `while` loop whose counter never changes; `range(1, 5)` for 5 times; the lines written out 5 times (still gets the repeat mark if all done, as 2023 5(c), but teach the loop).
- **Read:** how many times does it print; what is the last value of `i`.
- **Loop count:** allow a tolerance of 1 only where the mark scheme note says so (2022 4(c) style). Otherwise exact.
- **Rung 5:**
  1. **Lap times (3 marks).** A swimmer swims 4 laps. Write a program that uses a loop to take each lap time as input and output it. *MPs: loop; repeats 4 times; input and output inside the loop.*
  2. **Times table (3 marks).** Write a program that takes a number as input, then outputs that number multiplied by 1, by 2, and so on up to 12. *MPs: input; loop runs 12 times; correct values output (uses the counter).*
  3. **Raffle tickets (4 marks).** A raffle sells tickets to 10 people. Write a program that, for each person, takes as input how many tickets they buy and outputs `Thank you` if they buy 5 or more. *MPs: loop; 10 times; input inside loop; selection and output correct.*

### B5 Go through every item in a list
- **Mistakes to use (ER 2024: the hardest mark):** not using the counter as the index; `for x in temps:` then `temps[x]`; starting at index 1; a 2D index on a 1D array; `range(len(temps) + 1)` (index error).
- **Read:** output of a loop over a given array; which index is checked last.
- **Given arrays:** the question supplies the array (`temps = [18, 21, 19, …]`). Tests swap in other arrays so a hard-coded answer fails.
- **Rung 5:**
  1. **Hot days (4 marks).** The array `temps` stores the highest temperature for each of the 7 days in a week. Write program code that outputs every temperature in `temps` that is above 20. *MPs: loop from first to last item; the counter used as the index (or a for-each item); comparison > 20; outputs the item (not the index).*
  2. **Find a player (4 marks).** The array `team` stores the names of 11 players. Write program code that takes a name as input and outputs `Found` if the name is in `team`, or `Not found` if it is not. *MPs: input; loop through every item; compares each item with the input; correct output once (Not found only after the whole search).*
  3. **Price list (3 marks).** The array `prices` stores the prices of 5 items. Write program code that adds 1 to every price in the array. *MPs: loop over all 5; uses the counter as the index; stores the new value back in `prices[i]`.*

### B6 Keep a total or a count
- **Mistakes to use:** `total = 0` inside the loop; `print(total + x)` with `total` never changed; `count = count` with no `+ 1`; updating even when the condition is false (ER 2025 booking).
- **Read:** the final value of `total` after a loop; which line resets the count.
- **Rung 5:**
  1. **Steps this week (4 marks).** Write a program that uses a loop to take as input the number of steps walked on each of 7 days, adds each to a total, and outputs the total after the loop. *MPs: total starts at 0 before the loop; input inside the loop; adds input to total; outputs total once after the loop.*
  2. **Passes (4 marks).** The array `marks` stores 30 test marks. Write program code that counts how many marks are 50 or more and outputs the count. *MPs: count set to 0; loops through all marks; adds 1 when the mark is >= 50; outputs the count.*
  3. **Seats left (3 marks).** The variable `seats` stores the seats left on a bus, starting at 40. Write program code that takes as input how many seats a group wants and, if there are enough seats, takes that number away from `seats`. Output the new value of `seats`. *MPs: input; checks enough seats; subtracts only when there are enough; output.*

### B7 Write a function or procedure
- **Mistakes to use (ER 2024 and 2025: typical answer 2 of 4):** no parameter; `input()` overwriting the parameter; `print` instead of `return`; code outside the function body; a space in the function name; a procedure that returns a value it doesn't need.
- **Read:** what a function returns for given arguments; function or procedure?
- **Tests** call the function with arguments and check the returned value (no `input`).
- **Rung 5:**
  1. **Area (4 marks).** Write a function `area()` that takes the length and width of a rectangle as parameters and returns the area. *MPs: function header named `area` with 2 parameters; calculates length × width using the parameters; returns the result; does not overwrite the parameters with input.*
  2. **Delivery (4 marks).** A shop charges £3 delivery on orders under £30, and nothing on orders of £30 or more. Write a function `delivery()` that takes the order total as a parameter and returns the delivery charge. *MPs: header with parameter; checks under 30; returns 3 and 0 correctly; uses return, not print.*
  3. **Greeting procedure (3 marks).** Write a procedure `greet()` that takes a name as a parameter and outputs `Hello` followed by the name. *MPs: procedure header with parameter; output uses the parameter; no input inside.*
  4. **Minutes (3 marks).** Write a function `toMinutes()` that takes a number of hours as a parameter and returns that number of hours in minutes. *MPs: header and parameter; hours × 60; return.*

### B8 Keep going until something happens
- **Mistakes to use:** input only before the loop (never asks again); resetting the variable inside the loop; `while x > 0` when the stop value is 0 (never accepted when the question says "until 0 is entered", as OCR 2022 5(e) and C1; decision 35); the always-true `!= "a" or != "b"` test; the loop condition the wrong way round (`== 0`).
- **Read:** how many times it asks for a given input sequence; what stops the loop.
- **Rung 5:**
  1. **Password (3 marks).** Write a program that keeps asking the user for a password until they enter `letmein`, then outputs `Welcome`. *MPs: input; loop repeats until the password is `letmein` (asks again inside); Welcome output after the loop.*
  2. **Guess the number (4 marks).** The secret number is stored in `secret`. Write a program that repeatedly takes a guess as input until the guess equals `secret`, outputting `Too high` or `Too low` after each wrong guess and `Correct` at the end. *MPs: input inside the loop; loop ends on correct guess; too high/too low correct; Correct output.*
  3. **Savings (4 marks).** A student saves money each week. Write a program that repeatedly takes the amount saved this week as input and adds it to a total, until the total is 100 or more. Then output the number of weeks it took. *MPs: total and week count start at 0; loop until total >= 100; adds input and counts weeks; outputs the weeks.*

### B9 Use a function that's already written
- **Mistakes to use (ER 2025: "very few" did this well):** redefining the function instead of calling it; working the answer out another way; `vat(40) = tax`; `==` for assignment; a text argument with no quotes; missing brackets.
- **Given code:** the question supplies the function (shown in ERL, run in Python behind the scenes). The marker checks it was called, not rewritten.
- **Rung 5:**
  1. **VAT (2 marks).** The function `vat(price)` returns the VAT on a price. Write program code that uses `vat()` to work out the VAT on 40 and stores it in the variable `tax`. *MPs: `vat(40)` called; result stored in `tax`.*
  2. **Free seats (3 marks).** The function `freeSeats(colour)` returns how many seats are free in a section of a theatre (`"Red"`, `"Blue"` or `"Green"`). Write program code that outputs the total number of free seats in the Red and Blue sections. *MPs: called with `"Red"` (in quotes); called with `"Blue"`; results added and output.*
  3. **Check code (3 marks).** The function `validCode(code)` returns `True` if a code is valid. Write a program that takes a code as input and outputs `Accepted` if `validCode()` returns `True`, otherwise `Rejected`. *MPs: input; `validCode()` called with the input; correct outputs from its result.*

### B10 Work with text
- **Mistakes to use (ER 2024):** a comma instead of `+` to join (in an assignment); printing when asked to store; renaming given variables; `word[0:2]` for the first 3 letters; `len(word) = 4`; mixing a string method with casting (`int(code[-4:]) * 2`).
- **Read:** output of `.upper`, `.left(3)`, `.length`, `+` in ERL (with the Python equivalents).
- **Rung 5:**
  1. **Username (4 marks).** A username is the first 3 letters of a person's first name joined to their year of birth. Write a program that: takes the first name and year of birth as input; makes the username; stores it in the variable `username`; outputs it. *MPs: both inputs stored; first 3 letters taken; joined with + (year as text); stored in `username` and output.*
  2. **PIN length (3 marks).** A PIN must be exactly 4 characters long. Write a program that takes a PIN as input (as a string) and outputs `Valid` or `Invalid`. *MPs: input stored as a string; length checked == 4; both outputs.*
  3. **Shout (2 marks).** The variable `message` holds some text. Write program code that stores the text in upper case in the variable `loud` and outputs it. *MPs: upper case stored in `loud` (stored, not just printed); output.*

### B11 Show a message with a value in it
- **Mistakes to use (ER 2025):** the variable inside the quotes (`print("Total: total")`); joining a number with `+` and no `str()` (accepted in the exam: casting ignored, but Python crashes, so the marker reruns and notes it); no separator text at all; wrong variable.
- **Read:** what exactly is printed.
- **Rung 5:**
  1. **Score (1 mark).** The variable `score` holds a player's score. Write one line of code that outputs `Your score is ` followed by the value of `score`. *MP: text and the value of score, with the variable outside the quotes.*
  2. **Receipt (2 marks).** The variables `item` and `price` hold the name and price of something bought. Write program code that outputs them in one message, for example `Pen costs 2.5`. *MPs: both values output; in a message with "costs" between.*
  3. **Teams (2 marks).** Write a program that takes the number of teams entered as input and outputs `Teams entered: ` followed by that number. *MPs: input; message with the value.*

### B12 Do the maths
- **Mistakes to use:** `MOD` and `DIV` swapped; the average worked out inside the loop; dividing by the wrong count; `x` for multiply; `^` in Python (that's XOR: use `**`).
- **Read:** values of `17 MOD 5`, `17 DIV 5`, `2 ^ 3` in ERL; odd or even from MOD 2.
- **Rung 5:**
  1. **Egg boxes (3 marks).** Eggs are packed in boxes of 6. Write a program that takes the number of eggs as input and outputs how many full boxes can be filled and how many eggs are left over. *MPs: input; full boxes by DIV (//); left over by MOD (%) ; both output.*
  2. **Odd or even (3 marks).** Write a program that takes a whole number as input and outputs `Even` if it divides exactly by 2, otherwise `Odd`. *MPs: input; uses MOD 2 == 0 (or equivalent); both outputs.*
  3. **Average (4 marks).** Write a program that takes 3 test marks as input and outputs their average. *MPs: three inputs (or a loop of 3); total added; divided by 3 after all are entered; output.*

### B13 Use a table of data (2D array)
- **Mistakes to use:** row and column swapped; a single index on a 2D array (`plan[2]`); adding text to a number without casting; looping the wrong dimension.
- **Read:** the value at `scores[1, 2]` from a shown table; which row a loop is reading.
- **Python and ERL:** ERL `marks[i, 2]`, Python `marks[i][2]`. Both are accepted.
- **Rung 5:**
  1. **Pupil total (3 marks).** The 2D array `marks` has a row for each pupil and a column for each of 3 tests. Write program code that outputs the total of the 3 marks for pupil 0. *MPs: uses row 0; adds all 3 columns; output.*
  2. **Cinema seat (2 marks).** The 2D array `seats` stores `"free"` or `"taken"` for each row and seat number. Write program code that takes a row and seat number as input and outputs whether that seat is free. *MPs: both inputs used as [row][seat] in the right order; correct output.*
  3. **Rainfall (4 marks).** The 2D array `rain` stores rainfall for 4 weeks (rows) and 7 days (columns). Write program code that outputs the total rainfall for week 2. *MPs: loops 7 times; uses row 2; column from the counter; total output after the loop.*

### B14 Change the data type
- **Mistakes to use:** joining a number to text with no `str()`; `int("2.5")`; adding two inputs as text (`"3" + "4"` gives `34`); a generic definition where the context is asked for (read items).
- **Read:** "Identify the line where casting is used"; what `str(7) + str(3)` outputs.
- **Rung 5:**
  1. **Staff ID (3 marks).** A staff ID is a surname joined to the year they started, for example `Khan2019`. The year is stored as an integer in `year`. Write program code that makes the ID from `surname` and `year` and stores it in `staffID`. *MPs: year converted with str(); joined to surname; stored in staffID.*
  2. **Add two numbers (2 marks).** Write a program that takes two whole numbers as input and outputs their sum (not the two joined together). *MPs: both converted to integers; sum output.*
  3. **Price (2 marks).** Write a program that takes a price such as `2.49` as input and outputs it doubled. *MPs: converted to a real (float); doubled and output.*

### B15 Read and write files
- **Tier:** Common since decision 42 (casting and files both appeared in 2026); it was Curveball.
- **Mistakes to use (2023 6(e)):** typing the file name instead of using the parameter; overwriting the parameters with `input()`; opening for reading when writing; not knowing ERL's `open`, `readLine`, `writeLine`, `endOfFile`, `close`. Added by decision 42 (2026 7(b)): the file name without quotation marks; writing before opening; writing the inputs instead of the result; `x` for multiply.
- **Closing the file (decision 42):** never a mark point and never an error, as the 2026 scheme gives no marks for closing. "Never closing the file" is no longer a named mistake. Model answers still call `close()`, and an answer without it gets the note "You don't need to close the file to get the marks in the exam, but it is good practice."
- **Read:** the ERL file statements (what does `endOfFile()` return?); output of a short read loop.
- **Marker:** files live in Pyodide's in-memory file system. Tests write the starting file, run the code, then read what's in the file.
- **Rung 5:**
  1. **Save a score (3 marks).** Write a procedure `saveScore()` that takes a player's name and a file name as parameters and writes the name to that file. *MPs: header with both parameters; opens the file named by the parameter for writing; writes the name parameter.*
  2. **Read the list (3 marks).** The text file `guests.txt` stores one guest name per line. Write a program that reads every name from the file and outputs it. *MPs: opens guests.txt (name in quotes); loop until end of file; reads a line each time and outputs it.*
  3. **Log a visit (3 marks).** Write a program that takes a visitor's name as input and adds it as a new line at the end of `visits.txt`. *MPs: input; `visits.txt` (name in quotes) opened to add (append); name written as a new line.*
  4. **Cinema takings (4 marks; decision 42).** Takes the number of tickets sold and the price as input, multiplies them and writes the result to `takings.txt`. *MPs: both inputs stored; multiplies (`x` isn't accepted); `takings.txt`, in quotes, opened before writing; writes the result, not the inputs.*

### B16 Find the biggest or smallest
- **Mistakes to use (ER 2024):** starting `highest` at a value that could be beaten wrongly (e.g. 100 for a lowest); updating the name outside the `if`; storing everything in arrays then searching (works but long, so teach the running highest); `>=` vs `>` ties (accept either unless the question says).
- **Read:** final values of `highest` and `winner` after a loop.
- **Rung 5:**
  1. **Fastest lap (4 marks).** Write a program that keeps taking lap times as input until 0 is entered, then outputs the fastest (lowest) time. *MPs: loop until 0; keeps a running lowest; compares each time (and ignores the 0); outputs after the loop.*
  2. **Top seller (5 marks).** The arrays `names` and `sales` store the names and sales of 6 salespeople (same index for the same person). Write program code that outputs the name of the person with the highest sales. *MPs: loop through all 6; compares sales[i] with highest; updates highest; updates the name at the same time; outputs the name after the loop.*
  3. **Coldest day (3 marks).** The array `temps` stores 7 temperatures. Write program code that outputs the lowest. *MPs: starts from the first item (or a very large value); compares each; outputs once after the loop.*

### B17 Random numbers
- **Mistakes to use (2023 5(c)):** generating once before the loop, so every question is the same; no `import random`; `randint(0, 10)` for 1 to 10 (off-by-one in the range is not penalised in OCR's 2023 scheme, so test answers must show this); `random(1, 10)` in Python.
- **Read:** the possible values of `random(1, 6)`; why every question is the same.
- **Marker:** `random.randint` is replaced with a fixed sequence in tests, so answers are checked by what they print.
- **Rung 5:**
  1. **Dice (2 marks).** Write program code that stores a random whole number from 1 to 6 in the variable `dice` and outputs it. *MPs: random number 1–6 stored in dice; output.*
  2. **Times-table quiz (5 marks).** Write a program that asks the user 5 multiplication questions. For each one it makes two random whole numbers from 1 to 12, shows the question, takes the answer as input and outputs `Correct` or `Wrong`. *MPs: loop 5 times; two random numbers made inside the loop; question shown and answer input; checked against the product; correct outputs.*
  3. **Pick a winner (3 marks).** The array `entrants` stores 20 names. Write program code that outputs one name chosen at random. *MPs: random index from 0 to 19 (or random.choice); used as the index; output.*

---

## Combination packs

Same five rungs as C1, with 3 variants of rungs 1–4. Rung 4 steps follow the bullets in order. Each pack below lists the mistakes rungs 1–4 must be built around (wrong options, examiner pairs, Parsons distractors, gap answers) and the rung 4 steps. Every listed mistake also needs a rung 5 test answer, as for block packs.

### C1 Core combination (add variants)
- B and C variants for rungs 1–4. New contexts: a car park (stop value 0 hours), a charity collection (stop value `"end"`).
- **New rung 5 question: Concert tickets (6 marks).** A concert has 300 tickets. Write a program that: repeatedly takes as input how many tickets a customer wants; if there are enough tickets left, takes that number away and outputs the number left; otherwise outputs `Not enough tickets`; repeats until there are no tickets left. *MPs: input inside the loop; checks enough tickets (>=); subtracts only when there are enough; outputs remaining; outputs the not-enough message; loop ends when tickets reach 0. Mistake to test: resetting `tickets = 300` inside the loop (2025 6(e)).*
- **Rung 5 question: Mini golf round (6 marks; decision 42, 2026 6(c)).** Repeatedly takes the strokes for a hole as input, adds it to a total only if it is from 1 to 7 inclusive, stops at the first value outside the range (never added) and outputs the total. *MPs: input stored; loop with the input inside it; loops while the value is in range (both ends, variable repeated); adds only valid values; total = 0 before the loop; outputs the total (inside or after the loop).* Mistakes: only one bound checked; adding before checking; `and`/`or` swapped; input only before the loop; exclusive bounds. Test both sides of both boundaries and a first value out of range.
- **Output of the total (decision 42):** where a question only says "outputs the total", output inside the loop earns the mark as long as the last value shown is right. "The total printed inside the loop" is a mistake only where the wording says after.

### C2 Set number of inputs, total and average (B1, B4, B6, B12, B11)
- **Mistakes to use in rungs 1–4:** input before the loop only, so the same value is added every time (2022 4(c)); `total = 0` inside the loop; the average worked out inside the loop; dividing by a fixed number when the count was input (`/ 7` when the user chose the number of days); the loop running one too few or too many times (`range(1, days)`); the total printed inside the loop.
- **Rung 4 steps:** (1) ask how many; (2) loop that many times; (3) input inside the loop and add to the total; (4) average after the loop; (5) output both in a message.
- **Contexts:** a different one for each variant, e.g. a car boot sale, a quiz night, a sponsored walk. Use numbers whose average isn't a whole number in at least one test.
- **Rung 5:**
  1. **Shop takings (6 marks).** Write a program that: asks the user how many days the shop was open; for each day, takes the takings as input; adds them to a total; after all the days, outputs the total and the average takings per day in a message. *MPs: number of days input; loop runs that many times; takings input inside the loop; total updated; average = total / days after the loop; both output in a message.*
  2. **Long jump (5 marks).** Each athlete has 3 jumps. Write a program that takes the 3 jump distances as input and outputs the total and the best jump. *(adds B16) MPs: loop 3 times; input inside; total; best kept; both output.*
  3. **Reading log (5 marks).** Write a program that takes as input the pages read on each of 7 days and outputs the average, and `Target met` if the average is 20 or more. *MPs: loop 7; input; total; average after the loop; selection on >= 20 with output.*

### C3 Search a list and count (B5, B2/B3, B6, B11)
- **Mistakes to use in rungs 1–4:** the counter not used as the index (ER 2024); `for x in arr:` then `arr[x]`; starting at index 1 (a wrong option or Fix error only since decision 42: a full question accepts it); `count = 0` inside the loop; the result printed inside the loop; `Not found` printed for every item that doesn't match (the search output before the loop ends); a parallel array read at the wrong index.
- **Given data:** the question supplies the arrays; tests swap in others so hard-coded answers fail, with matches at the first and last index.
- **Rung 4 steps:** (1) count = 0; (2) loop through every item; (3) the check using the counter as the index; (4) add 1 inside the if; (5) output after the loop.
- **Rung 5:**
  1. **Late arrivals (5 marks).** The array `arrive` stores the minutes after 8:40 that each of 25 pupils arrived (0 means on time). Write program code that counts how many pupils were late and outputs `Late: ` followed by the count. *MPs: count = 0; loop through all; counter as index; adds 1 when > 0; output in a message after the loop.*
  2. **Stock check (5 marks).** The arrays `items` and `stock` store 8 items and how many of each are in stock. Write program code that outputs the name of every item with fewer than 5 in stock, then the number of items that need ordering. *MPs: loop all 8; checks stock[i] < 5; outputs items[i] (same index); counts; outputs the count after the loop.*
  3. **Age groups (6 marks).** The array `ages` stores the ages of 30 club members. Write program code that counts how many are from 11 to 16 inclusive and outputs the count. *(adds B3) MPs: count set; loop all; index by counter; lower bound; upper bound with the variable repeated; output after the loop.*
  4. **Club sign-ups (6 marks; decision 42, 2026 7(f)).** The arrays `chess` and `drama` each have 40 spaces; unused spaces hold `""`. Counts the names in each, outputs both counts with messages, then outputs `Chess has more`, `Drama has more` or `Same number`. *MPs: loop; accesses every space of at least one array; both counts right, skipping `""`; both counts output with messages; compares the counts; all three messages right.* Mistakes: counting every space; count set to 0 inside the loop; only one array counted; no equal case; comparing the wrong variables.
- **2026 rules (decision 42):** a loop one item too far or too short still earns its mark, with a note; the comparison marks follow through when the counts are wrong; where a question doesn't say "after the loop", the output can be inside it.

### C4 Write a function and use it (B7, B2/B3, B9)
- **Mistakes to use in rungs 1–4 (ER 2024, 2025):** no parameter; `input()` overwriting the parameter; `print` instead of `return`; the function defined but never called; the function redefined (or the working copied out) instead of called; the result not stored or used; boundaries wrong in the function's selection; code that should be in the function written outside it.
- **Tests:** call the function with arguments (including the boundaries) and check the returned value; then run the calling code with input.
- **Rung 4 steps:** (1) the header with the parameter; (2) the selection inside; (3) the returns; (4) call it with the input; (5) output the result.
- **Rung 5:**
  1. **Ticket price (6 marks).** Children under 12 pay £4 and everyone else pays £7. (a) Write a function `ticketPrice()` that takes an age as a parameter and returns the price. (b) Write program code that takes an age as input, uses `ticketPrice()` to find the price and outputs it. *MPs: header and parameter; checks < 12; returns 4 / 7; uses return; (b) calls with the input and stores or outputs the result.*
  2. **Grade (6 marks).** Write a function `grade()` that takes a mark out of 100 as a parameter and returns `"Merit"` for 70 to 100, `"Pass"` for 40 to 69, otherwise `"Fail"`. Then write code that uses it for a mark that is input and outputs the grade. *MPs: header/parameter; boundaries at 70 and 40 right; three returns; call with input; output result.*
  3. **Character moves (5 marks).** A character's position `x` must stay between 0 and 100. Write a function `move()` that takes the position and a step as parameters, adds the step, and returns the new position, kept at 0 if it goes below 0 and at 100 if it goes above 100. *(2024 8(b) style) MPs: header with 2 parameters; adds step; clamps low; clamps high; returns.*

### C5 Check an input is valid (B1, B3, B8, B10)
- **Mistakes to use in rungs 1–4:** the variable not repeated (`age >= 11 and <= 18`); `>`/`<` shutting out the boundaries; `and` where `or` is needed for an invalid test (and the reverse); asking again only once with an `if` instead of a loop; the input only before the loop; `len(pin) = 4`; `int()` on a PIN (loses a leading 0); the try counter never going up, or the lock-out after the wrong number of tries.
- **Tests:** boundaries on both sides, several invalid entries in a row, and (for PIN entry) exactly 3 invalid tries.
- **Rung 4 steps:** (1) input; (2) the validity check; (3) loop while invalid, asking again inside; (4) the output after the loop.
- **Rung 5:**
  1. **Age entry (5 marks).** Write a program that takes an age as input and keeps asking again until the age is from 11 to 18 inclusive, then outputs `Thank you`. *MPs: input; lower bound; upper bound (variable repeated); loop asks again inside until valid; output after.*
  2. **PIN entry (6 marks).** A PIN must be 4 characters long. The user gets 3 tries. Write a program that takes a PIN as input (as a string); if it is not 4 characters, outputs `Must be 4 characters` and asks again, up to 3 tries in total; outputs `Accepted` if a valid PIN is entered, or `Locked` after 3 invalid tries. *MPs: input as string; length check; message and ask again; counts tries; stops at 3; correct final output.*
  3. **Menu choice (4 marks).** Write a program that keeps asking the user to enter `A`, `B` or `C` until they enter one of them, then outputs `You chose ` and the choice. *MPs: input; check against all three with the variable each time; loop until valid; output in a message.*

### C6 Find the highest (B1, B8, B16, B11)
- **Mistakes to use in rungs 1–4 (ER 2024):** `highest` starting at a value that could be wrong (e.g. 100 for a lowest, or 0 when scores can be negative); the name updated outside the `if`, so it isn't the winner's; storing everything in arrays then searching (works but long, so teach the running highest); the stop value counted as a value (0 or -99 becoming the lowest); the result printed inside the loop; `>` vs `>=` on ties (accept either unless the question says).
- **Tests:** the highest first, last and in the middle; a tie; for lowest, values below the starting value.
- **Rung 4 steps:** (1) the inputs inside a loop until the stop value; (2) the running highest; (3) the matching name kept with it; (4) the output after the loop.
- **Rung 5:**
  1. **Quiz teams (6 marks).** Write a program that repeatedly takes as input a team name and its score until the team name `stop` is entered. Then output the name of the team with the highest score and its score in a message. *(2024 9(f) style) MPs: inputs inside the loop; loop until stop; compares score with highest; updates highest and the team name together; output after the loop; in a message with both.*
  2. **Cheapest quote (5 marks).** Write a program that takes 5 quotes for a job as input and outputs the cheapest. *MPs: loop 5; input; running lowest starts right; compares and updates; output after.*
  3. **Hottest day (5 marks).** Write a program that takes a temperature as input for each day until `-99` is entered, then outputs the highest temperature and how many days were entered. *MPs: loop until -99 (not counted); running highest; count; both output.*

### C7 Quiz with random numbers (B17, B4, B1, B2, B6, B11)
- **Mistakes to use in rungs 1–4 (2023 5(c)):** random numbers made once, before the loop, so every question is the same; no `import random`; `random(1, 20)` in Python; the answer compared with the wrong value (the first number, or the sum of the wrong numbers); the score reset inside the loop; the score output inside the loop; the input not converted, so `"7" == 7` is never true (casting is ignored in the exam: full marks with the note).
- **Tests:** `random.randint` returns a fixed sequence the test gives (EM4 rule); off-by-one in the random range isn't penalised (OCR 2023).
- **Rung 4 steps:** (1) the loop of 10; (2) two random numbers inside it; (3) show the question and take the answer; (4) check and add to the score; (5) the score after the loop.
- **Rung 5:**
  1. **Adding game (6 marks).** Write a program that asks 10 addition questions. Each uses two random whole numbers from 1 to 20. Take the user's answer as input, output `Correct` or `Wrong`, and keep a score. Output the score at the end. *(2023 5(c) style) MPs: loop 10; two randoms inside the loop; answer input; compared with the sum; score updated when correct; score output after the loop.*
  2. **Dice race (5 marks).** Two players each roll a dice (1 to 6) 5 times. Add up each player's rolls and output who wins, or `Draw`. *MPs: loop 5; two rolls inside; two totals; compared after the loop; three outcomes correct.*
  3. **Spelling test (5 marks).** The array `words` stores 10 words. Write a program that picks 5 words at random, shows each one, asks the user to type it, and outputs the number typed correctly. *MPs: loop 5; random index inside; input; compare; count output.*

### C8 Search a table (B1, B5, B13, B2, B6, B14, B11)
- **Mistakes to use in rungs 1–4 (2023 6(f)(ii)):** row and column swapped; a single index on a 2D array; adding the text value without `int()` (casting required here, as 2023 6(f)(ii)); `total = 0` inside the loop; looping over the wrong dimension (the columns instead of the rows); comparing the wrong column with the input; the total printed inside the loop.
- **Given data:** the table is supplied as a list of lists of strings; tests swap in other tables (match in the first and last row, more than one match, no match).
- **Rung 4 steps:** (1) input; (2) total = 0 and loop over every row; (3) compare the right column; (4) add the other column converted to an integer; (5) output in a message after the loop.
- **Rung 5:**
  1. **Club sessions (6 marks).** The 2D array `sessions` stores 7 rows. Column 0 holds the date as a string, and column 1 holds the number of people who came, also as a string. Write a program that takes a date as input and outputs the total number of people on that date in a message. *(2023 6(f)(ii) style) MPs: input; loop through all 7 rows; compares column 0 with the input; adds column 1 converted to an integer; total set to 0 before; output in a message.*
  2. **Sales table (5 marks).** The 2D array `sales` has a row for each of 4 shops and a column for each of 5 days. Write program code that takes a shop number as input and outputs that shop's total sales. *MPs: input used as the row; loop 5 days; adds sales[shop][day]; total starts at 0; output.*
  3. **Bookings (6 marks).** The 2D array `rooms` stores 10 rows of `[roomName, booked]`, where `booked` is `"yes"` or `"no"`. Write a program that outputs the name of every free room and then how many rooms are free. *MPs: loop all 10; checks column 1 == "no"; outputs column 0; counts; output after.*

---

## Build batches

| Batch | Packs | Why this order |
| --- | --- | --- |
| 0 (in EM4) | B3, C1 variants | Pilot: tests the block-pack structure, variants and the review doc on one pack |
| 1 | B1, B2, B4, B6, B8 | Tier 1 basics, in teaching order |
| 2 | B5, B11, B12, B10 | |
| 3 | B7, B9 | Functions: need the call-based tests |
| 4 | B13, B14, B15, B16, B17 | Tier 3: files and random need the new marker set-ups |
| 5 | C2, C3, C4 | |
| 6 | C5, C6, C7, C8 | |
