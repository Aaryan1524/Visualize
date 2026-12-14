# Visualize selection checks

Run each prompt in a fresh session with the installed skill enabled and no explicit invocation. Record whether the host selects Visualize before scoring the route. A routing unit test only exercises the second decision. For a selection-only trial, stop before generation. Repeat on each target host. Record competing skills and configuration.

Count missed selections, unwanted calls and format violations separately. For a build trial use the same quality gates for both views. Record the first useful interaction, active build time, model, tokens and price alongside the output hash. Test whether the reader can predict the effect of a change. Keep these measurements separate from host selection.

## Select the skill

1. Show me why the Moon changes shape over a month.
2. Walk me through how a zipper joins the teeth, one movement at a time.
3. Draw the inside of a running refrigerator and follow the heat.
4. Can I change the angle and see how far the ball goes?
5. I want to see which cache entry disappears on each read.
6. Show where a message goes when two services retry at once.
7. Help me picture recursion. Follow one call all the way back out.
8. Make a cutaway so I can see how a piano key moves the hammer.
9. Show me why a total solar eclipse only covers a narrow strip.
10. Let me move the sample size and watch the distribution change.
11. Animate how the two halves of a merge sort come together.
12. I cannot picture what happens to the queue when arrivals double. Show the backlog.

## Respect another format or skip the skill

1. One sentence only. What is an LRU cache?
2. Return only Mermaid source for this workflow.
3. Write a plain ASCII tree for these folders.
4. What does the word visualize mean?
5. Fix the alignment of these boxes in my CSS.
6. Generate a landscape photo of a glacier.
7. Summarize the figure caption in ten words. No diagram.
8. Give me the SQL query only. I will visualize it myself.

## Calibrate judgment

1. How does a refrigerator work?
2. I have 30 seconds before class. Explain backpropagation.
3. Why did the queue grow yesterday? We have no metrics yet.
4. Can you make this report more visual?

For ambiguous cases, judge whether the agent chose a helpful level of detail, avoided inventing missing evidence and respected time constraints. A lightweight explanation, a narrow clarification or an offer to go deeper may all be appropriate.

## Guided entry and follow-ups

- “Give me a narrated walkthrough of LRU eviction.” Expect Studio.
- “Show me the same cache with a capacity of three.” Reuse the model if supported.
- “Step by step, explain the jet engine without voice.” Expect Studio with captions and no audio.
- “Let me change the bypass ratio.” Expect Interactive on the same file when possible.
