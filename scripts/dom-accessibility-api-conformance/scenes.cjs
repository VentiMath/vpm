"use strict";
// Exercise the same input shapes in jsdom and a browser. Keep all labels
// synthetic and identify each check by its position and tag.
const samples = [
  "<button>Sign up</button>",
  '<button aria-label="Clear notes"><svg aria-hidden="true"><title>Erase</title></svg></button>',
  '<button aria-labelledby="acct grade"><b>ignored</b></button><span id="grade">Blue</span><span id="acct">Team</span>',
  '<button id="open" aria-labelledby="open what" aria-label="Open"></button><span id="what">paper</span>',
  '<button aria-labelledby="gone" aria-label="Fallback"></button>',
  '<button aria-labelledby="first first"><span>One</span></button><span id="first">Shared</span>',
  '<button aria-describedby="date limit" title="other">Save</button><p hidden id="limit">one try</p><p id="date">Today</p>',
  '<button aria-labelledby="desc"></button><span id="desc" hidden>Only for assistive technology</span>',
  "<button hidden>Invisible</button>",
  "<button disabled>Save</button>",
  '<button style="visibility:hidden">Back</button>',
  '<button aria-hidden="true">Back</button>',
  '<button style="opacity:0">Back</button>',
  "<button><span hidden>Hide</span>Copy</button>",
  '<button><span style="display:none">Ghost</span>Read</button>',
  '<a href="/learn"><span>Core</span><span><div><span>Read</span><span>Again</span></div></span></a>',
  "<h2><span>Contest</span> <b>results</b></h2>",
  '<a href="/paper" title="Open results">Scores <img alt="PDF"></a>',
  '<input id="x" type="email"><label for="x">Email</label>',
  '<input id="x"><label for="x">First</label><label for="x">name</label>',
  '<label>Answer <input data-subject value="10"></label>',
  '<label><input data-subject type="checkbox"> Save it</label>',
  '<input type="radio" aria-label="Red">',
  '<input type="range" aria-label="Time" value="3">',
  '<input type="search" aria-label="Find">',
  '<input type="search" list="things" aria-label="Look up">',
  '<input type="number" aria-label="Count">',
  '<input type="password" aria-label="Password">',
  '<input type="reset">',
  '<input type="button" value="Show">',
  '<input type="submit">',
  '<input type="image" alt="Open">',
  '<textarea id="note" title="Draft"></textarea><label for="note">Notes</label>',
  '<select aria-label="Mode"><option>Day</option><option>Night</option></select>',
  '<select multiple aria-label="Teams"><option selected>Red</option></select>',
  "<fieldset><legend>Division <b>B</b></legend><label>Name<input></label></fieldset>",
  "<table><caption>Team scores</caption><tr><td>4</td></tr></table>",
  '<img alt="Problem diagram" title="Figure 1">',
  '<img alt="">',
  '<svg viewBox="0 0 24 24"><title>Previous question</title></svg>',
  '<div role="button" aria-disabled="true">Next</div>',
  '<div role="heading" aria-level="3">Summary</div>',
  '<div role="radio" aria-checked="true">Draft</div>',
  '<div role="dialog" aria-labelledby="head"><h2 id="head">Reminders</h2></div>',
  '<div role="group" aria-label="Scoring"><i>Other</i></div>',
  '<div role="option">Two</div>',
  '<div role="tab">Accounts</div>',
  '<div role="gridcell">4</div>',
  '<div role="switch checkbox">Timer</div>',
  '<div role="status">Submitted</div>',
  '<nav aria-label="Lessons"><a href="/">Start</a></nav>',
  '<section aria-labelledby="title"><h1 id="title">Academy</h1></section>',
  '<output aria-label="Total">100</output>',
  "<summary>More</summary>",
  '<button aria-owns="status">Result </button><span id="status">saved</span>',
  '<div aria-hidden="true"><button data-subject>Hidden ancestor</button></div>',
  '<div style="display:none"><a data-subject href="/">Home</a></div>',
  '<button aria-labelledby="t"></button><span id="t">Score <input value="3"> of 5</span>',
  '<button><span role="slider" aria-valuetext="Half"></span></button>',
  '<span role="generic" aria-label="Ignored"></span>',
];
function observe(doc, api) {
  const host = doc.createElement("div");
  doc.body.append(host);
  const result = [];
  try {
    for (const html of samples) {
      host.innerHTML = html;
      const node =
        host.querySelector("[data-subject]") || host.firstElementChild;
      result.push({
        role: api.getRole(node),
        name: api.computeAccessibleName(node),
        description: api.computeAccessibleDescription(node),
        hidden: api.isInaccessible(node),
        excluded: api.isSubtreeInaccessible(node),
        ...(api.isDisabled && { disabled: api.isDisabled(node) }),
      });
    }
    return result;
  } finally {
    host.remove();
  }
}
module.exports = { samples, observe };
