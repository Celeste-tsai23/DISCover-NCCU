import { DISCType } from '../types';

export interface DISCOption {
  optionId: string;
  trait: DISCType; // internal scoring only — never shown to respondent
  textZh: string;
  textEn: string;
}

export interface DISCQuestion {
  id: string; // Q01 .. Q24
  number: number;
  type: 'single' | 'ranking';
  categoryZh: string;
  categoryEn: string;
  topicZh: string;
  topicEn: string;
  promptZh: string;
  promptEn: string;
  options: DISCOption[];
}

export const DISC_QUESTIONS: DISCQuestion[] = [
  // CATEGORY 1: 日常生活與行為偏好
  {
    id: 'Q01',
    number: 1,
    type: 'single',
    categoryZh: '日常生活與行為偏好',
    categoryEn: 'Daily Life & Behavioral Preferences',
    topicZh: '朋友聚餐',
    topicEn: 'Dining with Friends',
    promptZh: '當你和朋友討論今天要去哪裡吃飯時，你通常會怎麼做？',
    promptEn: 'When you and your friends are deciding where to eat, what do you usually do?',
    options: [
      { optionId: 'Q01_D', trait: 'D', textZh: '快速提出幾個選擇，並協助大家做出決定。', textEn: 'Suggest a few options quickly and help the group make a decision.' },
      { optionId: 'Q01_I', trait: 'I', textZh: '分享有趣的新餐廳，讓討論更有氣氛。', textEn: 'Share exciting new restaurants and make the discussion more engaging.' },
      { optionId: 'Q01_S', trait: 'S', textZh: '先詢問大家的偏好，找出每個人都能接受的選擇。', textEn: "Ask about everyone's preferences and find an option that suits the group." },
      { optionId: 'Q01_C', trait: 'C', textZh: '先比較價格、評價與交通便利性，再提出建議。', textEn: 'Compare prices, reviews, and convenience before making a recommendation.' },
    ],
  },
  {
    id: 'Q02',
    number: 2,
    type: 'single',
    categoryZh: '日常生活與行為偏好',
    categoryEn: 'Daily Life & Behavioral Preferences',
    topicZh: '購買商品',
    topicEn: 'Buying a Product',
    promptZh: '當你準備購買一件新商品時，你通常最重視什麼？',
    promptEn: 'When buying a new product, what do you usually prioritize?',
    options: [
      { optionId: 'Q02_D', trait: 'D', textZh: '是否能快速滿足我的需求。', textEn: 'Whether it meets my needs efficiently.' },
      { optionId: 'Q02_I', trait: 'I', textZh: '設計是否有趣，以及使用體驗是否令人期待。', textEn: 'Whether the design is exciting and the experience feels enjoyable.' },
      { optionId: 'Q02_S', trait: 'S', textZh: '是否是熟悉、值得信任且使用起來安心的品牌。', textEn: 'Whether it is familiar, reliable, and comfortable to use.' },
      { optionId: 'Q02_C', trait: 'C', textZh: '規格、品質及價格是否合理。', textEn: 'Whether its specifications, quality, and price are reasonable.' },
    ],
  },
  {
    id: 'Q03',
    number: 3,
    type: 'single',
    categoryZh: '日常生活與行為偏好',
    categoryEn: 'Daily Life & Behavioral Preferences',
    topicZh: '規劃假日',
    topicEn: 'Planning a Day Out',
    promptZh: '當你規劃一個和朋友出遊的假日時，你比較傾向？',
    promptEn: 'When planning a day out with friends, what do you tend to do?',
    options: [
      { optionId: 'Q03_D', trait: 'D', textZh: '先決定主要行程，再安排大家出發。', textEn: 'Decide the main activities and get everyone moving.' },
      { optionId: 'Q03_I', trait: 'I', textZh: '提出不同的新鮮活動，讓旅程充滿趣味。', textEn: 'Suggest exciting new activities to make the trip enjoyable.' },
      { optionId: 'Q03_S', trait: 'S', textZh: '安排大家都舒服且不會太累的行程。', textEn: 'Plan a comfortable schedule that works for everyone.' },
      { optionId: 'Q03_C', trait: 'C', textZh: '確認交通、時間、預算與行程細節。', textEn: 'Check transportation, timing, budget, and itinerary details.' },
    ],
  },
  {
    id: 'Q04',
    number: 4,
    type: 'single',
    categoryZh: '日常生活與行為偏好',
    categoryEn: 'Daily Life & Behavioral Preferences',
    topicZh: '進入陌生環境',
    topicEn: 'Joining a New Club',
    promptZh: '當你第一次參加一個不熟悉的社團活動時，你通常會？',
    promptEn: 'When attending an unfamiliar club activity for the first time, what do you usually do?',
    options: [
      { optionId: 'Q04_D', trait: 'D', textZh: '主動了解活動目標，找出自己可以參與的事情。', textEn: "Find out the activity's goals and identify how I can contribute." },
      { optionId: 'Q04_I', trait: 'I', textZh: '主動和新朋友聊天，認識不同的人。', textEn: 'Start conversations and meet new people.' },
      { optionId: 'Q04_S', trait: 'S', textZh: '先觀察團體互動，再慢慢融入大家。', textEn: "Observe the group's interactions before gradually joining in." },
      { optionId: 'Q04_C', trait: 'C', textZh: '先理解活動規則及流程，再決定如何參與。', textEn: 'Understand the rules and procedures before deciding how to participate.' },
    ],
  },

  // CATEGORY 2: 決策與問題解決
  {
    id: 'Q05',
    number: 5,
    type: 'single',
    categoryZh: '決策與問題解決',
    categoryEn: 'Decision-Making & Problem Solving',
    topicZh: '面對新的任務',
    topicEn: 'Starting a New Project',
    promptZh: '當老師公布一項新的課堂專案時，你通常會？',
    promptEn: 'When your professor announces a new course project, what do you usually do?',
    options: [
      { optionId: 'Q05_D', trait: 'D', textZh: '先確立目標與任務，讓團隊立即開始行動。', textEn: 'Set clear goals and tasks so the team can start moving.' },
      { optionId: 'Q05_I', trait: 'I', textZh: '提出不同的創意方向，鼓勵大家一起討論。', textEn: 'Suggest creative directions and encourage everyone to brainstorm.' },
      { optionId: 'Q05_S', trait: 'S', textZh: '了解每位組員的想法，協助團隊形成共識。', textEn: "Understand each teammate's ideas and help the group reach a consensus." },
      { optionId: 'Q05_C', trait: 'C', textZh: '先分析作業要求與相關資料，再規劃執行方式。', textEn: 'Analyze the requirements and relevant information before planning the work.' },
    ],
  },
  {
    id: 'Q06',
    number: 6,
    type: 'single',
    categoryZh: '決策與問題解決',
    categoryEn: 'Decision-Making & Problem Solving',
    topicZh: '資訊不完整',
    topicEn: 'Incomplete Information',
    promptZh: '當團隊必須在資訊尚未完整的情況下做決定時，你會？',
    promptEn: 'When your team needs to make a decision before all the information is available, what do you do?',
    options: [
      { optionId: 'Q06_D', trait: 'D', textZh: '根據現有資訊做出可調整的決定，先推進工作。', textEn: 'Make an adjustable decision using the available information and move forward.' },
      { optionId: 'Q06_I', trait: 'I', textZh: '邀請大家提出不同可能性，尋找新的解決方向。', textEn: 'Invite different ideas and explore alternative possibilities.' },
      { optionId: 'Q06_S', trait: 'S', textZh: '確認組員是否都能接受目前的決定方式。', textEn: 'Check whether everyone is comfortable with how the decision is being made.' },
      { optionId: 'Q06_C', trait: 'C', textZh: '找出最重要的資訊缺口，補充必要證據後再決定。', textEn: 'Identify the critical information gaps and gather essential evidence before deciding.' },
    ],
  },
  {
    id: 'Q07',
    number: 7,
    type: 'single',
    categoryZh: '決策與問題解決',
    categoryEn: 'Decision-Making & Problem Solving',
    topicZh: '選擇專案主題',
    topicEn: 'Choosing a Project Topic',
    promptZh: '當小組需要從多個專案主題中選擇一個時，你最重視？',
    promptEn: 'When your team must choose among several project topics, what matters most to you?',
    options: [
      { optionId: 'Q07_D', trait: 'D', textZh: '主題能否達成明確成果及具有實際影響力。', textEn: 'Whether the topic can deliver clear results and meaningful impact.' },
      { optionId: 'Q07_I', trait: 'I', textZh: '主題是否具有創意、吸引力及展示空間。', textEn: 'Whether the topic is creative, engaging, and exciting to present.' },
      { optionId: 'Q07_S', trait: 'S', textZh: '主題是否符合多數組員的興趣與合作期待。', textEn: 'Whether it aligns with the interests and expectations of the group.' },
      { optionId: 'Q07_C', trait: 'C', textZh: '主題是否具備足夠資料、可行性與研究深度。', textEn: 'Whether it has sufficient data, feasibility, and research depth.' },
    ],
  },
  {
    id: 'Q08',
    number: 8,
    type: 'single',
    categoryZh: '決策與問題解決',
    categoryEn: 'Decision-Making & Problem Solving',
    topicZh: '發現執行問題',
    topicEn: 'Progress Obstacles',
    promptZh: '當你發現專案進度出現問題時，你通常會？',
    promptEn: "When you notice a problem with the project's progress, what do you usually do?",
    options: [
      { optionId: 'Q08_D', trait: 'D', textZh: '立即找出阻礙，調整任務並推進工作。', textEn: 'Identify the obstacle, adjust the tasks, and move the work forward.' },
      { optionId: 'Q08_I', trait: 'I', textZh: '召集大家討論，尋找新的方法與可能性。', textEn: 'Bring everyone together to brainstorm new approaches.' },
      { optionId: 'Q08_S', trait: 'S', textZh: '了解組員遇到的困難，協助彼此配合。', textEn: "Understand teammates' difficulties and help them coordinate." },
      { optionId: 'Q08_C', trait: 'C', textZh: '檢查造成問題的原因、資料與工作流程。', textEn: 'Examine the underlying causes, data, and workflow.' },
    ],
  },

  // CATEGORY 3: 團隊合作與分工
  {
    id: 'Q09',
    number: 9,
    type: 'single',
    categoryZh: '團隊合作與分工',
    categoryEn: 'Teamwork & Role Division',
    topicZh: '第一次小組會議',
    topicEn: 'First Team Meeting',
    promptZh: '第一次和新組員開會時，你通常會扮演什麼角色？',
    promptEn: 'During the first meeting with new teammates, what role do you usually take?',
    options: [
      { optionId: 'Q09_D', trait: 'D', textZh: '協助設定目標、分工及完成期限。', textEn: 'Help establish goals, responsibilities, and deadlines.' },
      { optionId: 'Q09_I', trait: 'I', textZh: '帶動討論、分享想法，讓大家更快熟悉彼此。', textEn: 'Facilitate discussion, share ideas, and help everyone get acquainted.' },
      { optionId: 'Q09_S', trait: 'S', textZh: '傾聽組員需求，確保每個人都有發言機會。', textEn: 'Listen to teammates and ensure everyone has a chance to contribute.' },
      { optionId: 'Q09_C', trait: 'C', textZh: '整理會議資訊，確認專案要求及執行細節。', textEn: 'Organize meeting information and clarify requirements and details.' },
    ],
  },
  {
    id: 'Q10',
    number: 10,
    type: 'single',
    categoryZh: '團隊合作與分工',
    categoryEn: 'Teamwork & Role Division',
    topicZh: '分配工作',
    topicEn: 'Distributing Tasks',
    promptZh: '當小組需要分配專案工作時，你比較在意？',
    promptEn: 'When your team distributes project tasks, what do you care about most?',
    options: [
      { optionId: 'Q10_D', trait: 'D', textZh: '每項任務是否有明確負責人及完成期限。', textEn: 'Whether each task has a clear owner and deadline.' },
      { optionId: 'Q10_I', trait: 'I', textZh: '組員是否能參與自己感興趣、能發揮創意的工作。', textEn: 'Whether teammates can work on tasks that interest them and use their creativity.' },
      { optionId: 'Q10_S', trait: 'S', textZh: '分工是否公平，組員是否能互相支持。', textEn: 'Whether the workload is fair and teammates can support one another.' },
      { optionId: 'Q10_C', trait: 'C', textZh: '工作內容、交付標準及技能需求是否清楚。', textEn: 'Whether task requirements, quality standards, and needed skills are clear.' },
    ],
  },
  {
    id: 'Q11',
    number: 11,
    type: 'single',
    categoryZh: '團隊合作與分工',
    categoryEn: 'Teamwork & Role Division',
    topicZh: '小組報告',
    topicEn: 'Group Presentation',
    promptZh: '在準備一場重要的小組報告時，你最自然會投入哪個面向？',
    promptEn: 'When preparing an important group presentation, which area do you naturally focus on?',
    options: [
      { optionId: 'Q11_D', trait: 'D', textZh: '確保報告有明確結論，並準時完成。', textEn: 'Ensure the presentation has a clear conclusion and is completed on time.' },
      { optionId: 'Q11_I', trait: 'I', textZh: '設計吸引人的呈現方式及口頭表達。', textEn: 'Create an engaging presentation and delivery style.' },
      { optionId: 'Q11_S', trait: 'S', textZh: '協助組員整合內容，保持合作順暢。', textEn: 'Help teammates combine their work and collaborate smoothly.' },
      { optionId: 'Q11_C', trait: 'C', textZh: '檢查資料、論點、結構與內容正確性。', textEn: 'Check the accuracy of data, arguments, structure, and content.' },
    ],
  },
  {
    id: 'Q12',
    number: 12,
    type: 'single',
    categoryZh: '團隊合作與分工',
    categoryEn: 'Teamwork & Role Division',
    topicZh: '組員需要協助',
    topicEn: 'Supporting a Struggling Teammate',
    promptZh: '當一位組員遇到困難、無法順利完成任務時，你會？',
    promptEn: 'When a teammate is struggling to complete a task, what do you usually do?',
    options: [
      { optionId: 'Q12_D', trait: 'D', textZh: '協助找出可行的解決方案及下一步行動。', textEn: 'Help identify a practical solution and the next action.' },
      { optionId: 'Q12_I', trait: 'I', textZh: '鼓勵對方，並一起討論不同的解決方式。', textEn: 'Encourage them and brainstorm alternative approaches together.' },
      { optionId: 'Q12_S', trait: 'S', textZh: '先了解對方的處境，再提供所需要的支持。', textEn: 'Understand their situation and provide the support they need.' },
      { optionId: 'Q12_C', trait: 'C', textZh: '一起檢查問題細節，釐清具體困難與解法。', textEn: 'Review the details together to clarify the problem and possible solutions.' },
    ],
  },

  // CATEGORY 4: 人際溝通
  {
    id: 'Q13',
    number: 13,
    type: 'single',
    categoryZh: '人際溝通',
    categoryEn: 'Interpersonal Communication',
    topicZh: '表達不同意見',
    topicEn: 'Expressing Disagreement',
    promptZh: '當你不同意組員提出的想法時，你通常會？',
    promptEn: "When you disagree with a teammate's suggestion, what do you usually do?",
    options: [
      { optionId: 'Q13_D', trait: 'D', textZh: '直接提出不同意見，並說明可行的替代方案。', textEn: 'State my disagreement directly and suggest a practical alternative.' },
      { optionId: 'Q13_I', trait: 'I', textZh: '以開放的方式討論，鼓勵大家延伸更多想法。', textEn: 'Discuss it openly and encourage the group to explore more ideas.' },
      { optionId: 'Q13_S', trait: 'S', textZh: '先理解對方的立場，再以友善方式提出自己的看法。', textEn: 'Understand their perspective before expressing my own view respectfully.' },
      { optionId: 'Q13_C', trait: 'C', textZh: '透過資料及具體理由說明自己的判斷。', textEn: 'Explain my reasoning using evidence and specific arguments.' },
    ],
  },
  {
    id: 'Q14',
    number: 14,
    type: 'single',
    categoryZh: '人際溝通',
    categoryEn: 'Interpersonal Communication',
    topicZh: '分享專案進度',
    topicEn: 'Reporting Progress',
    promptZh: '當你向組員回報自己的工作進度時，你比較傾向？',
    promptEn: 'When reporting your progress to teammates, what is your preferred approach?',
    options: [
      { optionId: 'Q14_D', trait: 'D', textZh: '簡短說明成果、問題及下一步。', textEn: 'Summarize the results, obstacles, and next steps.' },
      { optionId: 'Q14_I', trait: 'I', textZh: '透過對話分享成果、想法及新的可能性。', textEn: 'Share progress, ideas, and new possibilities through conversation.' },
      { optionId: 'Q14_S', trait: 'S', textZh: '說明目前進度，並確認是否需要與其他組員協調。', textEn: 'Explain my progress and check whether coordination is needed.' },
      { optionId: 'Q14_C', trait: 'C', textZh: '提供清楚的紀錄、詳細資訊及完成標準。', textEn: 'Provide clear documentation, detailed information, and completion criteria.' },
    ],
  },
  {
    id: 'Q15',
    number: 15,
    type: 'single',
    categoryZh: '人際溝通',
    categoryEn: 'Interpersonal Communication',
    topicZh: '小組討論冷場',
    topicEn: 'Quiet Discussion',
    promptZh: '當小組討論突然沒有人提出意見時，你通常會？',
    promptEn: 'When a group discussion becomes quiet and no one is sharing ideas, what do you do?',
    options: [
      { optionId: 'Q15_D', trait: 'D', textZh: '提出一個明確的討論方向，讓大家繼續決策。', textEn: 'Introduce a clear direction to help the group continue making decisions.' },
      { optionId: 'Q15_I', trait: 'I', textZh: '提出有趣的問題或新想法，活絡討論氣氛。', textEn: 'Introduce an interesting question or idea to energize the discussion.' },
      { optionId: 'Q15_S', trait: 'S', textZh: '邀請較少發言的組員分享自己的想法。', textEn: 'Invite quieter teammates to share their thoughts.' },
      { optionId: 'Q15_C', trait: 'C', textZh: '重新整理討論重點，提出尚未釐清的問題。', textEn: 'Summarize the discussion and identify unresolved questions.' },
    ],
  },
  {
    id: 'Q16',
    number: 16,
    type: 'single',
    categoryZh: '人際溝通',
    categoryEn: 'Interpersonal Communication',
    topicZh: '接受回饋',
    topicEn: 'Receiving Feedback',
    promptZh: '當組員對你的工作成果提出修改建議時，你通常會？',
    promptEn: 'When a teammate suggests revisions to your work, what do you usually do?',
    options: [
      { optionId: 'Q16_D', trait: 'D', textZh: '確認最重要的修改項目，並儘快採取行動。', textEn: 'Identify the most important revisions and act on them quickly.' },
      { optionId: 'Q16_I', trait: 'I', textZh: '和對方討論想法，看看能否產生更好的方案。', textEn: 'Discuss their ideas and explore whether we can create a better solution.' },
      { optionId: 'Q16_S', trait: 'S', textZh: '先理解對方的期待，並尋找彼此都能接受的做法。', textEn: 'Understand their expectations and find an approach that works for both of us.' },
      { optionId: 'Q16_C', trait: 'C', textZh: '檢查修改建議的依據、細節及預期效果。', textEn: 'Examine the reasoning, details, and expected impact of the suggested changes.' },
    ],
  },

  // CATEGORY 5: 壓力與衝突處理
  {
    id: 'Q17',
    number: 17,
    type: 'single',
    categoryZh: '壓力與衝突處理',
    categoryEn: 'Pressure & Conflict Handling',
    topicZh: '截止日前的壓力',
    topicEn: 'Approaching Deadline',
    promptZh: '當專案截止日即將到來，但工作還沒完成時，你通常會？',
    promptEn: 'When a project deadline is approaching and work remains unfinished, what do you usually do?',
    options: [
      { optionId: 'Q17_D', trait: 'D', textZh: '重新排序任務優先順序，集中處理最重要的工作。', textEn: 'Reprioritize tasks and focus on completing the most important work.' },
      { optionId: 'Q17_I', trait: 'I', textZh: '鼓勵組員保持動力，並尋找有創意的解決方式。', textEn: 'Encourage the team and look for creative ways to finish the work.' },
      { optionId: 'Q17_S', trait: 'S', textZh: '確認大家的工作負荷，協助需要支援的組員。', textEn: "Check everyone's workload and support teammates who need help." },
      { optionId: 'Q17_C', trait: 'C', textZh: '逐項檢查剩餘工作，確保重要品質要求不被忽略。', textEn: 'Review the remaining tasks to ensure critical quality requirements are not overlooked.' },
    ],
  },
  {
    id: 'Q18',
    number: 18,
    type: 'single',
    categoryZh: '壓力與衝突處理',
    categoryEn: 'Pressure & Conflict Handling',
    topicZh: '組員發生衝突',
    topicEn: 'Resolving Team Conflict',
    promptZh: '當兩位組員對工作方向產生衝突時，你通常會？',
    promptEn: 'When two teammates disagree about the direction of the work, what do you usually do?',
    options: [
      { optionId: 'Q18_D', trait: 'D', textZh: '協助確定決策重點，讓專案能夠繼續前進。', textEn: 'Identify the key decision points so the project can move forward.' },
      { optionId: 'Q18_I', trait: 'I', textZh: '鼓勵雙方交換想法，探索新的共同方案。', textEn: 'Encourage both sides to exchange ideas and explore a new shared solution.' },
      { optionId: 'Q18_S', trait: 'S', textZh: '傾聽雙方感受，協助彼此理解與協調。', textEn: 'Listen to both perspectives and help them understand each other.' },
      { optionId: 'Q18_C', trait: 'C', textZh: '根據需求、資料及評估標準比較不同方案。', textEn: 'Compare the approaches using requirements, evidence, and evaluation criteria.' },
    ],
  },
  {
    id: 'Q19',
    number: 19,
    type: 'single',
    categoryZh: '壓力與衝突處理',
    categoryEn: 'Pressure & Conflict Handling',
    topicZh: '計畫突然改變',
    topicEn: 'Sudden Requirement Changes',
    promptZh: '當老師臨時修改專案要求時，你通常會？',
    promptEn: 'When your professor suddenly changes the project requirements, what do you usually do?',
    options: [
      { optionId: 'Q19_D', trait: 'D', textZh: '快速確認新的目標，調整計畫並開始執行。', textEn: 'Quickly identify the new goals, adjust the plan, and begin execution.' },
      { optionId: 'Q19_I', trait: 'I', textZh: '將變動視為新的機會，提出其他可能的做法。', textEn: 'Treat the change as an opportunity and suggest new possibilities.' },
      { optionId: 'Q19_S', trait: 'S', textZh: '先與組員確認大家能否適應新的工作安排。', textEn: 'Check whether everyone can adapt to the new arrangements.' },
      { optionId: 'Q19_C', trait: 'C', textZh: '仔細比較新舊要求，確認需要修改的所有項目。', textEn: 'Carefully compare the old and new requirements and identify what needs to change.' },
    ],
  },
  {
    id: 'Q20',
    number: 20,
    type: 'single',
    categoryZh: '壓力與衝突處理',
    categoryEn: 'Pressure & Conflict Handling',
    topicZh: '組員未如期交付',
    topicEn: 'Missed Teammate Deadline',
    promptZh: '當一位組員沒有在約定期限內完成工作時，你通常會？',
    promptEn: 'When a teammate misses an agreed deadline, what do you usually do?',
    options: [
      { optionId: 'Q20_D', trait: 'D', textZh: '確認新的完成期限，並調整任務以避免影響整體進度。', textEn: 'Establish a revised deadline and adjust tasks to protect overall progress.' },
      { optionId: 'Q20_I', trait: 'I', textZh: '主動和對方討論，鼓勵一起找出新的處理方法。', textEn: 'Start a conversation and encourage the teammate to find a new approach together.' },
      { optionId: 'Q20_S', trait: 'S', textZh: '先了解延遲原因，再協助安排合理的支援。', textEn: 'Understand the reason for the delay and arrange appropriate support.' },
      { optionId: 'Q20_C', trait: 'C', textZh: '確認延遲造成的影響、未完成項目及改善計畫。', textEn: 'Identify the impact, unfinished items, and a detailed recovery plan.' },
    ],
  },

  // CATEGORY 6: 行為偏好排序 (Q21-Q24)
  {
    id: 'Q21',
    number: 21,
    type: 'ranking',
    categoryZh: '行為偏好排序',
    categoryEn: 'Behavioral Preference Ranking',
    topicZh: '團隊中的自然貢獻',
    topicEn: 'Natural Team Contributions',
    promptZh: '在團隊合作中，哪些貢獻方式最符合你？',
    promptEn: 'Which ways of contributing to a team feel most natural to you?',
    options: [
      { optionId: 'Q21_D', trait: 'D', textZh: '推進目標與完成任務。', textEn: 'Driving goals and completing tasks.' },
      { optionId: 'Q21_I', trait: 'I', textZh: '分享創意與帶動討論。', textEn: 'Sharing ideas and energizing discussions.' },
      { optionId: 'Q21_S', trait: 'S', textZh: '支持組員與維持合作。', textEn: 'Supporting teammates and maintaining collaboration.' },
      { optionId: 'Q21_C', trait: 'C', textZh: '分析資訊與確保品質。', textEn: 'Analyzing information and ensuring quality.' },
    ],
  },
  {
    id: 'Q22',
    number: 22,
    type: 'ranking',
    categoryZh: '行為偏好排序',
    categoryEn: 'Behavioral Preference Ranking',
    topicZh: '理想工作環境',
    topicEn: 'Ideal Work Environment',
    promptZh: '以下哪些工作環境最能讓你發揮？',
    promptEn: 'Which work environments help you perform at your best?',
    options: [
      { optionId: 'Q22_D', trait: 'D', textZh: '有明確目標、決策空間與挑戰的環境。', textEn: 'An environment with clear goals, decision-making freedom, and challenges.' },
      { optionId: 'Q22_I', trait: 'I', textZh: '有自由交流、創意發揮與人際互動的環境。', textEn: 'An environment with open communication, creativity, and social interaction.' },
      { optionId: 'Q22_S', trait: 'S', textZh: '有互相支持、穩定節奏與合作共識的環境。', textEn: 'An environment with mutual support, a steady pace, and shared understanding.' },
      { optionId: 'Q22_C', trait: 'C', textZh: '有清楚標準、完整資訊與合理流程的環境。', textEn: 'An environment with clear standards, reliable information, and structured processes.' },
    ],
  },
  {
    id: 'Q23',
    number: 23,
    type: 'ranking',
    categoryZh: '行為偏好排序',
    categoryEn: 'Behavioral Preference Ranking',
    topicZh: '專案成功的關鍵',
    topicEn: 'Keys to a Successful Project',
    promptZh: '以下哪些因素最能代表你心中的成功專案？',
    promptEn: 'Which factors best represent a successful project to you?',
    options: [
      { optionId: 'Q23_D', trait: 'D', textZh: '達成預定目標並產生具體成果。', textEn: 'Achieving intended goals and delivering tangible results.' },
      { optionId: 'Q23_I', trait: 'I', textZh: '具有創新想法並能有效影響他人。', textEn: 'Creating innovative ideas and communicating them effectively.' },
      { optionId: 'Q23_S', trait: 'S', textZh: '組員合作順暢並建立良好關係。', textEn: 'Collaborating smoothly and building positive relationships.' },
      { optionId: 'Q23_C', trait: 'C', textZh: '成果具有正確性、完整性及高品質。', textEn: 'Producing accurate, complete, and high-quality work.' },
    ],
  },
  {
    id: 'Q24',
    number: 24,
    type: 'ranking',
    categoryZh: '行為偏好排序',
    categoryEn: 'Behavioral Preference Ranking',
    topicZh: '希望被組員如何形容',
    topicEn: 'Desired Teammate Description',
    promptZh: '你最希望組員如何形容你的合作方式？',
    promptEn: 'How would you most like your teammates to describe your collaboration style?',
    options: [
      { optionId: 'Q24_D', trait: 'D', textZh: '果斷、有效率且值得信賴的行動者。', textEn: 'A decisive, efficient, and dependable contributor.' },
      { optionId: 'Q24_I', trait: 'I', textZh: '有創意、熱情且善於交流的夥伴。', textEn: 'A creative, enthusiastic, and communicative teammate.' },
      { optionId: 'Q24_S', trait: 'S', textZh: '體貼、穩定且樂於支持他人的夥伴。', textEn: 'A considerate, consistent, and supportive teammate.' },
      { optionId: 'Q24_C', trait: 'C', textZh: '細心、可靠且具有邏輯的分析者。', textEn: 'A careful, reliable, and logical thinker.' },
    ],
  },
];

export interface DISCArchetypeMeta {
  type: DISCType;
  animalZh: string;
  animalEn: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  color: string;
  lightBg: string;
  emoji: string;
  traitsZh: string[];
  traitsEn: string[];
  strengthZh: string;
  strengthEn: string;
  watchOutZh: string;
  watchOutEn: string;
  commStyleZh: string;
  commStyleEn: string;
  complementZh: string[];
  complementEn: string[];
  suggestedRolesZh: string[];
  suggestedRolesEn: string[];
}

export const DISC_ARCHETYPES: Record<DISCType, DISCArchetypeMeta> = {
  D: {
    type: 'D',
    animalZh: '老虎',
    animalEn: 'Tiger',
    titleZh: '果斷行動者',
    titleEn: 'The Driven Leader',
    subtitleZh: 'D 型（老虎）· 決斷與行動導向',
    subtitleEn: 'D-Type (Tiger) · Decisive & Action-Oriented',
    color: '#D95933',
    lightBg: '#FCF0E5',
    emoji: '🐯',
    traitsZh: ['目標導向', '行動迅速', '決策明確'],
    traitsEn: ['Goal-Oriented', 'Action-Oriented', 'Decisive'],
    strengthZh: '你傾向快速掌握目標，將討論轉化為行動，並協助團隊維持執行效率。',
    strengthEn: 'You tend to clarify goals, turn discussions into action, and help the team maintain execution efficiency.',
    watchOutZh: '在追求進度時，可以適度確認其他組員的想法與需求。',
    watchOutEn: 'When focusing on progress, consider checking in with teammates about their ideas and needs.',
    commStyleZh: '明確目標、具體成果及清楚的下一步。',
    commStyleEn: 'Clear goals, concrete outcomes, and actionable next steps.',
    complementZh: ['C 型（貓頭鷹）提供分析及品質檢查。', 'S 型（無尾熊）提供協調與合作支持。'],
    complementEn: ['C-Types (Owl) provide analysis and quality checks.', 'S-Types (Koala) provide coordination and collaborative support.'],
    suggestedRolesZh: ['專案負責人', 'Scrum 時程管理', '專案執行推進', '商業開發'],
    suggestedRolesEn: ['Project Lead', 'Scrum Master', 'Project Execution', 'Business Development'],
  },
  I: {
    type: 'I',
    animalZh: '孔雀',
    animalEn: 'Peacock',
    titleZh: '創意溝通者',
    titleEn: 'The Creative Communicator',
    subtitleZh: 'I 型（孔雀）· 表達與人際影響力',
    subtitleEn: 'I-Type (Peacock) · Expressive & Engaging',
    color: '#2E73BF',
    lightBg: '#EBF5FA',
    emoji: '🦚',
    traitsZh: ['富有創意', '善於表達', '樂於互動'],
    traitsEn: ['Creative', 'Expressive', 'Socially Engaged'],
    strengthZh: '你傾向透過想法、表達與人際互動，為團隊帶來創意及討論動能。',
    strengthEn: 'You tend to bring creativity and energy to a team through ideas, communication, and interpersonal engagement.',
    watchOutZh: '可以將創意轉化為具體任務，並定期確認執行進度。',
    watchOutEn: 'Turn creative ideas into concrete tasks and regularly review progress.',
    commStyleZh: '開放討論、正向互動及分享想法的空間。',
    commStyleEn: 'Open discussions, positive interactions, and opportunities to exchange ideas.',
    complementZh: ['C 型（貓頭鷹）提供結構與可行性分析。', 'S 型（無尾熊）協助整合團隊需求。'],
    complementEn: ['C-Types (Owl) provide structure and feasibility analysis.', 'S-Types (Koala) help align and integrate team needs.'],
    suggestedRolesZh: ['簡報提案主講', '行銷企劃', 'UI/UX 設計', '使用者調研'],
    suggestedRolesEn: ['Presentation Lead', 'Marketing', 'UI/UX Design', 'User Research'],
  },
  S: {
    type: 'S',
    animalZh: '無尾熊',
    animalEn: 'Koala',
    titleZh: '穩定協作者',
    titleEn: 'The Supportive Collaborator',
    subtitleZh: 'S 型（無尾熊）· 傾聽與穩定協調',
    subtitleEn: 'S-Type (Koala) · Supportive & Steady',
    color: '#33994D',
    lightBg: '#EAF7EE',
    emoji: '🐨',
    traitsZh: ['善於傾聽', '穩定可靠', '重視合作'],
    traitsEn: ['Attentive Listener', 'Dependable', 'Collaborative'],
    strengthZh: '你傾向建立穩定的合作關係，理解組員需求並協助維持團隊共識。',
    strengthEn: "You tend to build stable working relationships, understand teammates' needs, and maintain team alignment.",
    watchOutZh: '除了支持組員，也可以主動表達自己的想法及工作界線。',
    watchOutEn: 'Alongside supporting others, consider expressing your own ideas and working boundaries.',
    commStyleZh: '友善、清楚、具互相支持的溝通方式。',
    commStyleEn: 'Respectful, clear, and supportive communication.',
    complementZh: ['D 型（老虎）協助推進決策。', 'I 型（孔雀）帶動創意與互動。'],
    complementEn: ['D-Types (Tiger) help accelerate decisions.', 'I-Types (Peacock) spark creativity and team energy.'],
    suggestedRolesZh: ['團隊協調者', '使用者調研', '溝通聯絡窗口', '專案整合支援'],
    suggestedRolesEn: ['Team Coordinator', 'User Research', 'Communication Lead', 'Project Support'],
  },
  C: {
    type: 'C',
    animalZh: '貓頭鷹',
    animalEn: 'Owl',
    titleZh: '分析策略家',
    titleEn: 'The Analytical Strategist',
    subtitleZh: 'C 型（貓頭鷹）· 邏輯與品質管理',
    subtitleEn: 'C-Type (Owl) · Analytical & Quality-Focused',
    color: '#8A38F5',
    lightBg: '#F5EDFC',
    emoji: '🦉',
    traitsZh: ['注重細節', '數據導向', '重視品質'],
    traitsEn: ['Detail-Oriented', 'Data-Driven', 'Quality-Focused'],
    strengthZh: '你傾向透過系統化思考、資料分析及細節檢查，協助團隊建立可靠且高品質的成果。',
    strengthEn: 'You tend to support reliable, high-quality team outcomes through systematic thinking, data analysis, and attention to detail.',
    watchOutZh: '資訊尚未完全確定時，可以與團隊討論適合的決策時機，避免過度延後執行。',
    watchOutEn: 'When information is incomplete, discuss an appropriate decision point with the team to avoid unnecessary delays.',
    commStyleZh: '清楚的資訊、合理的分析依據及明確品質標準。',
    commStyleEn: 'Clear information, evidence-based reasoning, and defined quality standards.',
    complementZh: ['D 型（老虎）協助加快行動及決策。', 'I 型（孔雀）協助創意表達及成果展示。'],
    complementEn: ['D-Types (Tiger) help accelerate action and decision-making.', 'I-Types (Peacock) elevate creative expression and presentation.'],
    suggestedRolesZh: ['資料分析師', '系統架構師', '品質管理 QA', '商業分析師'],
    suggestedRolesEn: ['Data Analyst', 'System Architect', 'Quality Assurance', 'Business Analyst'],
  },
};
