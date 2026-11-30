# Engine v2, card BP (queue round V2BP): a book from the shelf loads its own pictures (step 862)

Found 28 Nov by review r31 after book 2 got its 12 pictures (approved in the prologue review): the shelf page loads only the first
book's pictures, so A on a later book with pictures throws "unknown key" and the reader stops answering. **Step 862** (model):
pages/reader.js loads the chosen book's pictures before drawing it. **Checked 28 Nov** in a scratch copy: fails today, passes with
the one-line reference (thrown away).
