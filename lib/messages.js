// Message codes of the timetable feed: German | English | Traditional Chinese
const TABLE = `
2|Polizeieinsatz|Police operation|警方執勤
3|Feuerwehreinsatz auf der Strecke|Fire brigade operation on the line|沿線消防救援
4|Kurzfristiger Personalausfall|Short-notice staff shortage|臨時人員不足
5|Ärztliche Versorgung eines Fahrgastes|Medical care for a passenger|旅客需醫療協助
6|Betätigen der Notbremse|Emergency brake pulled|緊急煞車被啟動
7|Unbefugte Personen auf der Strecke|Unauthorised persons on the line|有人闖入軌道
8|Notarzteinsatz auf der Strecke|Emergency medical operation on the line|沿線緊急醫療救援
9|Streikauswirkungen|Effects of industrial action|罷工影響
10|Tiere auf der Strecke|Animals on the line|軌道上有動物
11|Unwetter|Severe weather|惡劣天氣
12|Warten auf ein verspätetes Schiff|Waiting for a delayed ship|等候誤點船班
13|Pass- und Zollkontrolle|Passport and customs control|護照與海關查驗
14|Defekt am Bahnhof|Technical fault at the station|車站設備故障
15|Beeinträchtigung durch Vandalismus|Disruption due to vandalism|遭人為破壞影響
16|Entschärfung einer Fliegerbombe|Bomb disposal|拆除未爆彈
17|Beschädigung einer Brücke|Damaged bridge|橋梁受損
18|Umgestürzter Baum auf der Strecke|Fallen tree on the line|樹木倒塌於軌道
19|Unfall an einem Bahnübergang|Accident at a level crossing|平交道事故
20|Tiere im Gleis|Animals on the track|軌道上有動物
21|Warten auf Anschlussreisende|Waiting for connecting passengers|等候轉乘旅客
22|Witterungsbedingte Beeinträchtigungen|Weather-related disruption|天候影響
24|Verspätung im Ausland|Delay abroad|於國外路段誤點
25|Bereitstellung weiterer Wagen|Additional coaches being attached|加掛車廂
26|Abhängen von Wagen|Coaches being detached|卸除車廂
28|Gegenstände auf der Strecke|Objects on the line|軌道上有異物
29|Ersatzverkehr mit Bus ist eingerichtet|Replacement buses are running|改由接駁巴士行駛
30|Personalausfall im Stellwerk|Staff shortage in the signal box|號誌站人員不足
31|Bauarbeiten|Construction work|施工
32|Längere Haltezeit am Bahnhof|Extended stop at a station|停站時間延長
33|Defekt an der Oberleitung|Overhead line fault|架空電線故障
34|Defekt an einem Signal|Signal fault|號誌故障
35|Streckensperrung|Line closed|路線封閉
36|Technische Störung am Zug|Technical fault on the train|列車技術故障
37|Kurzfristiger Fahrzeugausfall|Short-notice vehicle failure|車輛臨時故障
38|Defekt an der Strecke|Track fault|軌道故障
39|Hohes Verkehrsaufkommen|Heavy traffic|交通繁忙
40|Defektes Stellwerk|Signal box fault|號誌站故障
41|Defekt an einem Bahnübergang|Level crossing fault|平交道故障
42|Außerplanmäßige Geschwindigkeitsbeschränkung|Unscheduled speed restriction|臨時速限
43|Verspätung eines vorausfahrenden Zuges|Delay of a preceding train|前方列車誤點
44|Warten auf einen entgegenkommenden Zug|Waiting for an oncoming train|等候對向來車
45|Vorfahrt eines anderen Zuges|Another train has priority|禮讓其他列車
46|Vorfahrt eines anderen Zuges|Another train has priority|禮讓其他列車
47|Verspätete Bereitstellung|Train provided late|列車調度延遲
48|Verspätung aus vorheriger Fahrt|Delay from a previous journey|前一班次誤點
49|Kurzfristiger Personalausfall|Short-notice staff shortage|臨時人員不足
50|Kurzfristige Erkrankung von Personal|Staff illness at short notice|人員臨時病假
51|Verspätetes Personal aus vorheriger Fahrt|Staff delayed from a previous journey|乘務人員因前班次延誤
52|Streik|Industrial action|罷工
53|Unwetterauswirkungen|Effects of severe weather|惡劣天氣影響
54|Verfügbarkeit der Gleise derzeit eingeschränkt|Track availability currently limited|可用軌道受限
55|Technischer Defekt an einem anderen Zug|Technical fault on another train|其他列車故障
56|Laden der Antriebsbatterie|Charging the traction battery|列車電池充電中
57|Zusätzlicher Halt|Additional stop|臨時增加停靠
58|Umleitung|Diversion|改道行駛
59|Schnee und Eis|Snow and ice|冰雪影響
60|Witterungsbedingt verminderte Geschwindigkeit|Reduced speed due to weather|因天候減速行駛
61|Defekte Tür|Faulty door|車門故障
62|Behobener Defekt am Zug|Fault on the train now fixed|列車故障已排除
63|Technische Untersuchung am Zug|Technical inspection of the train|列車技術檢查
64|Defekt an einer Weiche|Points failure|轉轍器故障
65|Erdrutsch|Landslide|土石滑落
66|Hochwasser|Flooding|洪水
67|Behördliche Maßnahme|Measure by the authorities|政府機關措施
68|Hohes Fahrgastaufkommen|High passenger numbers|旅客眾多
69|Zug verkehrt mit verminderter Geschwindigkeit|Train running at reduced speed|列車減速行駛
70|WLAN nicht verfügbar|Wi-Fi not available|無 Wi-Fi 服務
71|Eingeschränktes WLAN|Limited Wi-Fi|Wi-Fi 服務受限
72|Info/Entertainment nicht verfügbar|Info/entertainment not available|車上資訊娛樂無法使用
73|Heute: Mehrzweckabteil vorne|Today: multi-purpose area at the front|今日多功能車廂在前方
74|Heute: Mehrzweckabteil hinten|Today: multi-purpose area at the rear|今日多功能車廂在後方
75|Heute: 1. Klasse vorne|Today: first class at the front|今日頭等車廂在前方
76|Heute: 1. Klasse hinten|Today: first class at the rear|今日頭等車廂在後方
77|1. Klasse fehlt|No first class|無頭等車廂
78|Ersatzverkehr mit Bus ist eingerichtet|Replacement buses are running|改由接駁巴士行駛
79|Mehrzweckabteil fehlt|No multi-purpose area|無多功能車廂
80|Abweichende Wagenreihung|Changed coach sequence|車廂順序變更
82|Mehrere Wagen fehlen|Several coaches missing|缺少多節車廂
83|Heute ohne fahrzeuggebundene Einstiegshilfe|No on-board boarding aid today|今日無車載上下車輔助設備
85|Ein Wagen fehlt|One coach missing|缺少一節車廂
86|Gesamter Zug ohne Reservierung|No seat reservations on this train|全車訂位失效
87|Einzelne Wagen ohne Reservierung|No seat reservations in some coaches|部分車廂訂位失效
90|Kein gastronomisches Angebot|No catering|無餐飲服務
91|Fahrradmitnahme nicht möglich|Bicycles cannot be carried|無法攜帶自行車
92|Fahrradmitnahme kann nicht garantiert werden|Bicycle spaces not guaranteed|不保證可攜帶自行車
93|Behindertengerechte Einrichtung fehlt|Accessible facilities missing|缺少無障礙設施
94|Ersatzbewirtschaftung|Substitute catering|替代餐飲服務
95|Universaltoilette fehlt|No accessible toilet|缺少無障礙廁所
96|Zustieg kann nicht garantiert werden|Boarding not guaranteed|不保證可上車
97|Hohe Auslastung|High occupancy|乘客擁擠
98|Sonstige Qualitätsmängel|Other quality defects|其他服務缺失
99|Verzögerungen im Betriebsablauf|Operational delays|營運延誤
`;

export const MESSAGES = new Map(TABLE.trim().split('\n').map((line) => {
  const [code, de, en, zh] = line.split('|');
  return [+code, { de, en, zh }];
}));

/** Messages that withdraw earlier ones ("train is formed correctly again", ...). */
export const REVOKES = {
  84: [73, 74, 75, 76, 80],
  88: Array.from({ length: 30 }, (_, i) => i + 70).filter((c) => c !== 99),
  89: [86, 87],
};
