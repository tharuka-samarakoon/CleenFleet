![CleenFleet — Track the Truck. Keep Sri Lanka Clean.](assets/cleenfleet-banner.png)

<p align="center"><strong>SparkX ’26 &nbsp; · &nbsp; Sri Lanka &nbsp; · &nbsp; Working prototype</strong></p>

<p align="center">
  <a href="https://www.figma.com/proto/N035zglXDjXB3iKipJppuf/Untitled?page-id=5%3A2&node-id=5-4"><b>Resident app</b></a> &nbsp; · &nbsp;
  <a href="https://www.figma.com/proto/yrHusvvfoxzgd2U7wy8IXX/Untitled?page-id=5%3A3&node-id=21-13"><b>Truck driver app</b></a> &nbsp; · &nbsp;
  <a href="https://www.figma.com/proto/LXb6KZffcgbC3Ig9MAd8Ez/Untitled?page-id=4%3A3&node-id=6-197"><b>Council dashboard</b></a>
</p>

**Which bags go out today? When will the truck arrive?** CleenFleet helps Sri Lankan households plan for collection. If the truck passes without collecting their waste, residents can report the missed pickup and follow the council’s response.

[Watch the walkthrough](https://drive.google.com/drive/folders/1LE3JVSAYFGznmORhDx7A9B5cyOttziJq?usp=sharing) · [Design rationale](docs/submission_2/SparkX26_S2_CleenFleet.pdf) · [Validation evidence](docs/submission_3/README.md)

## 🛠️ Working version (in development)

The resident app, driver app and council website now run on one database. Start all three with `npm install` and `npm run demo`. [Setup and architecture](docs/SETUP.md) · [Limitations](docs/submission_4/LIMITATIONS.md)

Use the generated password described in the setup guide. For a demo, start a route in the driver app, enable Demo GPS, and follow the truck from the resident app. Use the council dashboard to review reports.

**Round 4 AI disclosure.** Claude assisted with prototype development. ChatGPT helped prepare the repository, replace fixed local credentials and document setup and limitations.

## 🎬 Today vs. future

| AI-generated concept demo | What changes with CleenFleet |
| --- | --- |
| [Missed truck](docs/submission_3/evidence/concept-demos/Missed_Truck.mp4) | A resident misses the horn indoors. An advance alert gives them time to prepare for the next collection. |
| [Wheelchair accessibility](docs/submission_3/evidence/concept-demos/Wheelchair_Accessibility.mp4) | A wheelchair user reports waste blocking a path and gets an update when the crew clears it. |

These videos illustrate the proposed service. A live route pilot would require local authority approval.

## 📅 Why schedules come first

Residents who rely on the truck horn can miss it indoors. A fixed timetable helps them plan, but it cannot tell them when a truck is running late.

In our December survey, **14 of 16 residents** said they had missed the truck at least once in a typical month. When asked which features would help, residents could choose more than one.

| Feature | Residents who selected it |
| --- | ---: |
| Collection schedules | 14 of 16 |
| Arrival alerts | 13 of 16 |
| Live truck location | 10 of 16 |

Based on these responses, we plan to put today’s waste type and pickup window on the first screen, with the map one tap away.

## 🚛 How a pickup would work

| User | Before and during collection | If a pickup is missed |
| --- | --- | --- |
| Resident | Check which waste to prepare, see the truck’s latest location and receive arrival or delay alerts. | Send a photo and location, then track the report by ID. |
| Truck driver | Follow the assigned route and record stops while parked. | Record why a stop was missed and save the update offline if necessary. |
| Council supervisor | Publish schedules and monitor route progress. | Review the report, assign a crew and confirm collection before closing it. |

### When the signal drops

The proposed system would keep the last saved schedule visible and hide the arrival estimate when location data becomes outdated. Drivers could use the saved route and sync updates after reconnecting. Location sharing would require driver consent and council approval and would run only during active routes.

## 📊 Prototype testing

On 18–19 December 2026, 16 residents, three collection workers and two council officers responded to our voluntary Sinhala and English survey. Participants reported how they completed tasks in the Round 2 Figma prototype.

| Task | Without help | With help | Could not open or did not try |
| --- | ---: | ---: | ---: |
| Resident — Find the next pickup time and truck location | 9 | 4 | 2 |
| Driver — Find the next stop and record the outcome | 1 | 2 | 0 |
| Council admin — Find a missed pickup report and check route status | 0 | 2 | 0 |

One resident skipped the task question. Of the 15 who answered, **9 (60%)** reported completing the task without help. Two drivers and both council officers needed assistance. We plan to retest a direct schedule link, simpler stop controls and a clearer list of missed pickups.

The sample was small and self-selected. One respondent used a demo role. The results describe reported experiences and cannot establish repeat use or performance on a live route.

[Survey charts](docs/submission_3/evidence/Survey_Summary.pdf) · [Prototype test results](docs/submission_3/evidence/Prototype_Test_Results.pdf) · [Peer feedback](docs/submission_3/evidence/Peer_Feedback/)

## 🎯 Proposed pilot

We propose a four-week pilot with **30–50 volunteer households, one collection crew and one council supervisor**. Colombo was our initial area of interest. The pilot route remains unconfirmed and depends on local authority approval.

| Measure | Pilot target | How we would check it |
| --- | --- | --- |
| Unaided task completion | At least 80% in week one | Observe residents finding their next pickup and truck location. |
| Repeat use | At least 50% of initial users return by the second pickup | Compare anonymous return codes. |
| Missed pickups | 20% fewer than in the previous four weeks | Compare weekly diaries from the same households. |
| Report review | At least 80% reviewed within 24 hours | Compare submission and first-review timestamps. |

We would test hosting capacity and mobile data usage before deployment. If funding is limited, we would prioritise schedules and reporting over continuous tracking.

## 📂 Project milestones and submissions

| SparkX ’26 stage | Progress | Materials |
| --- | --- | --- |
| Round 1 · Problem and proposal | Proposal completed | [Project proposal](docs/submission_1/) |
| Round 2 · Interface design | Three clickable Figma interfaces completed | [Design files](docs/submission_2/prototype-export/) · [Walkthrough](docs/submission_2/walkthrough/Links.md) |
| Round 3 · Audience and market validation | Survey and task results documented | [Submission folder](docs/submission_3/) · [Evidence guide](docs/submission_3/README.md) |
| Live pilot | Proposed, pending approval | [Pilot cost sources](docs/submission_3/evidence/Cost_Sources/) |

<details>
<summary><strong>Proposed architecture and technology stack</strong></summary>


The resident and driver interfaces and the council dashboard would share a backend for schedules, route updates and reports. Any simulated truck positions used in demonstrations should be clearly labelled.

| Component | Proposed technology | Purpose |
| --- | --- | --- |
| Web interfaces | React and Vite | Build the resident, driver and council views. |
| Backend | Node.js and Express | Process route updates, schedules and missed pickup reports. |
| Storage | MySQL | Store routes, stops, assignments and report history. |
| Maps | Leaflet and OpenStreetMap | Show routes and the latest available truck location. |
| Live updates | Socket.IO | Deliver changes in route progress and delays. |

</details>

## 👥 Team CleenFleet

**SparkX ’26 · Inter-University Ideathon and Prototype Challenge**

- Tharuka Samarakoon — Team lead
- Induwara Ashinsana
- Hasitha Eranga
- Kalindu Sankalpa

---

### AI disclosure

The team collected the survey responses. Google Gemini, Claude and ChatGPT assisted with interface ideas, survey analysis, writing and layout. We also used AI tools to create the concept demonstrations and README banner.

### License

The team has not yet specified a project license. Third-party materials remain subject to their respective terms.

