let RESEARCH = {
	//Data
	rps(noFuel) {
		let r = 1 / 600
		r *= GROWTH.boost(1)
		if (FUEL.isActivated(1) && !noFuel) r *= FUEL.factorEff(1)

		return r
	},
	boosts: [
		{
			title: "Number",
			eff: xp => Math.cbrt(xp / 1200 + 1),
			rank_req: 7,
		}, {
			title: "Stored Time",
			eff: xp => Math.log10(xp / 3600 + 1) + 1,
			rank_req: 7,
		}, {
			title: "Fuel Cap",
			eff: xp => Math.log10(xp / 600 + 1) / 1.5 + 1,
			rank_req: 9
		}, {
			title: "Upgrade Bonus",
			eff: xp => (11 - 1 / (Math.log10(xp / 1e4 + 1) / 12 + 1)) / 10,
			rank_req: 10
		}, {
			title: "Growth",
			eff: xp => Math.log10(xp / 1e4 + 1) + 1,
			rank_req: 11
		}, {
			title: "Seedling",
			eff: xp => Math.pow(xp / 2e3 + 1, .2),
			rank_req: 12
		}, {
			title: "Growth Effect",
			eff: xp => Math.log10(xp / 1e5 + 1) / 2 + 1,
			rank_req: 13
		}, {
			title: "Fuel Efficiency",
			eff: xp => Math.sqrt(Math.log10(xp / 1e5 + 10)),
			rank_req: 14
		}, {
			title: "Sunlight",
			eff: xp => Math.log10(xp / 1e7 + 1) + 1,
			rank_req: 15
		}
	],

	//Boosts
	boost(id, def = 1) {
		return temp.research.eff[id] ?? def
	},

	//Gameplay
	assort(i, type) {
		let amt = 1
		if (player.research.mode) {
			amt = Math.ceil((type == "pos" ? player.research.amt : player.research[i].amt) / 2)
		}
		if (type == "pos" && player.research.amt >= amt) {
			player.research[i].amt += amt
			player.research.amt -= amt
		}
		if (type == "neg" && player.research[i].amt >= amt) {
			player.research[i].amt -= amt
			player.research.amt += amt
		}
	},

	tick(dt) {
		if (player.rank < 7) return
		player.research.amt += FUEL.calcRelativeTick(dt, 1) * this.rps(true)

		dt = FUEL.calcRelativeTick(dt, 2)
		dt *= GROWTH.boost(2)
		for (let id in this.boosts) player.research[id].xp += player.research[id].amt * dt
	},
	temp() {
		for (let [id, boosts] of Object.entries(this.boosts)) {
			temp.research.eff[id] = boosts.eff(player.research[id].xp)
		}
	},

	//HTML
	setup() {
		let h = ``
		for (var [i, boost] of Object.entries(this.boosts)) {
			h += `<div class="fuel" id="research_${i}">
				<h2>${boost.title}</h2>
				<span class='effect' id="research_${i}_eff"></span>
				<hr>

				<button onclick="RESEARCH.assort(${i}, 'pos')">+</button>
				<button onclick="RESEARCH.assort(${i}, 'neg')">-</button>
				<div id="research_${i}_assort"></div>
				<div id="research_${i}_xp"></div>
			</div>`
		}
		setElementHTML("research_boosts", h)		
	},
	html() {
		setElementHTML("research", format(Math.floor(player.research.amt), 0) + " Research")
		setElementHTML("research_next", "Next: " + formatTime((1 - player.research.amt % 1) / this.rps()))

		for (var [i, boost] of Object.entries(this.boosts)) {
			setElementDisplay("research_" + i, player.rank >= boost.rank_req)
			if (player.rank >= boost.rank_req) {
				setElementHTML("research_" + i + "_eff", format(temp.research.eff[i], i == 3 || i == 7 ? 3 : 2) + "x")
				setElementHTML("research_" + i + "_assort", format(player.research[i].amt, 0) + " assorted")
				setElementHTML("research_" + i + "_xp", `(XP: ${format(player.research[i].xp)})`)
			}
		}

		setElementDisplay("research_assort", player.rank >= 9, "inline")
		if (player.rank >= 9) setElementHTML('research_assort', "Assort 50%: " + (player.research.mode ? "ON" : "OFF"))
	},
}