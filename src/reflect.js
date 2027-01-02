/* What there is to reflect on. Plain questions, one at a time, and every one of them can be skipped. */
export const groups={'A day':['Morning check-in','Evening reflection','Gratitude'],'A stretch of time':['Weekly review','Monthly review','Quarterly review','Annual review','Birthday reflection','Five-year reflection'],Myself:['Self-discovery','Mood reflection','Relationships','Personal growth','A difficult time'],'Work and plans':['Career and goals','Goal completion','Project completion','Financial review','Trip reflection','Reset reflection'],Wandering:['Creative prompt','Philosophical question']};
// Reviews with a page of their own, where the same answers show in the planner and the stats.
export const reviewOf={'Weekly review':'week','Monthly review':'month','Annual review':'year'};
const questions={
  'Morning check-in':['What would make today feel like yours?','What are you carrying over from yesterday?','Who would you like to hear from today?','What can wait?'],
  'Evening reflection':['What stayed with you today?','Where did the day feel lighter?','What surprised you today?','What would you like to put down before you sleep?','Who made a difference to your day?'],
  Gratitude:['What is already good, even if it’s small?','Who would you thank, if nobody were listening?','What did someone do for you lately that they may have forgotten?','What ordinary thing would you miss most?'],
  'Quarterly review':['What has grown since the last season?','What took more from you than you expected?','What do you want to keep doing exactly as it is?','What can you let go of for now?'],
  'Birthday reflection':['What do you know today that you didn’t a year ago?','Which day of this year would you live again?','What are you ready to leave with last year?','What do you hope the next year makes room for?'],
  'Five-year reflection':['What did you picture five years ago, and what came instead?','What has stayed true about you the whole time?','What would you like to recognize in yourself five years from now?'],
  'Self-discovery':['When do you feel most like yourself?','What do people ask you for help with?','What did you love at ten that you still love?','Which opinion of yours has softened?','What are you curious about that has no use at all?','What do you pretend not to mind?'],
  'Mood reflection':['What helped me feel better this week?','What has been taking up my energy lately?','What would make tomorrow easier?','What am I glad happened?'],
  Relationships:['Who do you feel easy around, and why?','What have you wanted to say to someone and haven’t?','What kind of friend have you been lately?','Who would you like to know better?','What did someone teach you about care?'],
  'Personal growth':['What used to be hard and isn’t any more?','What are you practicing, whether or not it shows?','Which habit of thinking would you like to loosen?','What did a mistake teach you that nothing else could?'],
  'A difficult time':['What is the heaviest part, in plain words?','What has helped before, even a little?','What do you need that you haven’t asked for?','What would you say to a friend in the same place?','Is there one thing that can wait?'],
  'Career and goals':['What part of your work do you look forward to?','What would you try if nobody kept count?','Which goal still feels like yours, and which one feels borrowed?','What did you finish that deserves a sentence?'],
  'Goal completion':['What did it really take?','What changed along the way?','How would you like to mark it?'],
  'Project completion':['What are you glad you insisted on?','What would you do differently next time?','Who helped, and do they know?'],
  'Financial review':['What did you spend on that you’re glad about?','What felt tighter than it needed to?','What would you like money to make possible next?'],
  'Trip reflection':['What did the place smell and sound like?','Which moment won’t be in the photos?','What did you bring home that isn’t a thing?'],
  'Reset reflection':['What made you want to begin again?','What are you taking with you?','What would a gentle start look like?'],
  'Creative prompt':['Write the first page of a book about this week.','Describe a color without naming it.','Invent a small holiday. What happens on it?','Write a note found in the pocket of an old coat.','What would your room say about you?'],
  'Philosophical question':['What is enough?','Can a day be wasted?','What do you believe that you can’t prove?','Is it better to be understood or to be surprised?','What makes a place home?','What do we owe to people we’ll never meet?'],
};
const open=['What would you like to keep?','What would you like to change?','What have you not said yet?'];
export const questionsFor=type=>questions[type]||open;
export const daysOf=day=>Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
