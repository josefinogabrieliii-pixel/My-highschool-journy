/*
 * ============================================================
 *  EDIT THIS FILE to put in your own details.
 *  Open it with Notepad (or any text editor), change the words
 *  inside the quotation marks "like this", then save.
 *  Do not delete the quotation marks, commas or brackets.
 * ============================================================
 */
window.SITE = {

  /* ---------- ABOUT YOUR SCHOOL ---------- */
  school: {
    name: "TNHS",
    tagline: "Learning today, leading tomorrow",
    // Each line inside the [ ] is one paragraph. Add or remove paragraphs as you like.
    about: [
      "Tacurong National High School was established to provide accessible secondary education to students in Tacurong. Republic Act No. 7335, approved on April 1, 1992, provided for the establishment of Tacurong High School.",
      "Tacurong National High School provides quality education through dedicated teachers and diverse subjects. It also encourages students to develop their talents, teamwork, and leadership through clubs, sports, and school activities."
    ],
    // Small facts shown in a box next to the paragraphs. Remove any you do not need.
    facts: [
      { label: "Location",   value: "Tacurong City, New Isabela" },
      { label: "Founded",    value: "1994" },
      { label: "Motto",      value: "Learning Today, Leading Tomorrow." },
      { label: "School colors", value: "Blue and white" }
    ]
  },

  /* ---------- ABOUT YOU ---------- */
  me: {
    name: "Josefino L. Gabriel III",
    bio: "i like learning ICT and computer parts and its my dream to build one for my self :P",
    // Shown as a list in the "About Me" section. Add or remove lines as you like.
    details: [
      { label: "Age",        value: "15" },
      { label: "Birthday",   value: "November 16, 2010" },
      { label: "Address",    value: "Tacurong city,Sultan Kudarat" },
      { label: "Grade / Section", value: "Grade 10 - Edison" },
      { label: "Hobbies",    value: "Gaming, listing to music, watching Unstable SMP" },
      { label: "Contact",    value: "josefinogbrieliii@gmail.com" }
    ]
  },

  /* ---------- PICTURES ----------
   * Easiest way: put your pictures in the matching folder and name them
   * 1.jpg, 2.jpg, 3.jpg ... up to 10.jpg   (.png and .webp also work).
   *
   * If you want to keep the original file names instead, list them in "files",
   * for example:  files: ["party.jpg", "field-trip.png", "quiz-bee.jpg"]
   * and the site will use those names instead of 1, 2, 3...
   *
   * "titles" are optional captions shown when a picture is opened.
   */
  grades: [
    { key: "grade7",  label: "Grade 7",  number: "7",  folder: "images/grade7",  count: 10, files: ["g7(1).jpg", "g7(2).jpg", "g7(3).jpg", "g7(4).jpg", "g7(1).jpg", "g7(2).jpg", "g7(3).jpg", "g7(4).jpg", "g7(2).jpg", "g7(3).jpg"], titles: [] },
    { key: "grade8",  label: "Grade 8",  number: "8",  folder: "images/grade8",  count: 10, files: ["g8(1).jpg", "g8(2).jpg", "g8(3).jpg", "g8(4).jpg", "g8(5).jpg", "g8(6).jpg", "g8(7).jpg", "g8(8).jpg", "g8(9).jpg", "g8(10).jpg"], titles: [] },
    { key: "grade9",  label: "Grade 9",  number: "9",  folder: "images/grade9",  count: 10, files: ["g9(1).jpg", "g9(2).jpg", "g9(3).jpg", "g9(4).jpg", "g9(5).jpg", "g9(6).jpg", "g9(7).jpg", "g9(9).jpg", "g9(10).jpg", "g9(8).jpg"], titles: [] },
    { key: "grade10", label: "Grade 10", number: "10", folder: "images/grade10", count: 10, files: ["g10(1).jpg", "g10(2).jpg", "g10(3).jpg", "g10(4).jpg", "g10(5).jpg", "g10(6).jpg", "g10(7).jpg", "g10(8).jpg", "g10(9).jpg", "g10(10).jpg"], titles: [] }
  ],

    tesda: {
    label: "TESDA Certificates",
    folder: "images/tesda",
    count: 10,
    files: [
      "Certificate_of_Completion (1).jpg",
      "Certificate_of_Completion (9).jpg",
      "Certificate_of_Completion (10).jpg",
      "Certificate_of_Completion_NEW (1) (2).jpg",
      "Certificate_of_Completion_new (3).jpg",
      "Certificate_of_Completion_new (13).jpg",
      "Certificate_of_Completion_NEW (11).jpg",
      "Certificate_of_Completion_NEW (12).jpg",
      "Certificate_of_Completion (15).jpg",
      "Certificate_of_Completion_NEW (13).jpg"
    ],
    titles: []
  },

  /* ---------- VIDEOS ----------
   * Put your video files in the "videos" folder and write their names below.
   * You can also paste a YouTube link instead, for example:
   *   src: "https://youtu.be/xxxxxxxxxxx"
   */
  videos: [
    { title: "hazard and safe responce", src: "videos/TLE hazard and safe responce video.mp4" },
    { title: "music video", src: "videos/Music video.mp4" },
    { title: "parts of the motherboard", src: "videos/tle type shii.mp4" }
  ],
  music: {
    src: "music/song1.mp3",
    title: "Who's Lovin' You (neverbadagain Hoodtrap Remix)",
    artist: "The jacksons",
    volume: 0.5,
    loop: true,
    autoplay: true
  },

  calculator: true,

  lumi: {
    label: "Lumi Games",
    games: [
      { title: "arithmetic math game", url: "https://app.lumi.education/run/gTcu8i" },
      { title: "bingo game", url: "https://app.lumi.education/run/n9Bhup" },
      { title: "card game ", url: "https://app.lumi.education/run/X5iJRs" },
      { title: "memory game", url: "https://app.lumi.education/run/x_HmpO" },
      { title: "drag the word game", url: "https://app.lumi.education/run/sk6e7F" },
      { title: "questions gamee", url: "https://app.lumi.education/run/brZZWX" },
      { title: "find the words game", url: "https://app.lumi.education/run/5g1g5Y" },
      { title: "one correct answer only", url: "https://app.lumi.education/run/NS4Tid" },
      { title: "true or false game", url: "https://app.lumi.education/run/FphA-M" },
      { title: "set of questions game", url: "https://app.lumi.education/run/bNNQ5z" }
    ]
  },
  /* Your school logo: save it as images/logo.png (or .jpg, .webp, .svg). */
  logo: "images/school logo/TNHS-FINAL.png",

  /* Optional photo of yourself for the About Me section: images/me.jpg (or .png, .webp). */
  profilePhoto: "images/me.jpg",

  /* File endings the site will try, in order. */
  exts: ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG", "WEBP"]
};
