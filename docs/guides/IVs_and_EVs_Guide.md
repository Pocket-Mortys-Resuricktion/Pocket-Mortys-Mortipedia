# IVs and EVs Guide
If you're active in the Pocket Mortys community, you've probably heard players talking about IVs and EVs, or seen screenshots in trades with different stat values that you don't see in-game. This guide is meant to help explain what those all mean and why you should pay attention to them.

## What are IVs?
**"IVs"** are **"Individual Values"** and are a special set of stats given to every Morty when it comes into existence. They are integers that range in value from **0** to **16**, with **0** being **"the worst"** and **16** being **"the best."** However you can't get "0 IV" in game so the worst you can get is 1.

In **Campaign** mode, your starting :001Morty:  Morty is guaranteed to have max IVs (16 ATK, 16 Def, 16 SPD, 16 HP).

All other Mortys have their Attack, Defense, and Speed IVs randomly generated, and then their HP IV is simply an average of the other three.

IVs are unique in that you cannot change them. Even if you trade or level the Morty, its IVs will stay the same.

## What are EVs?
**"EVs"** are **"Effort Values"** and are also a special set of stats given to each Morty, but these stats can be increased over time. They are integers that range in value from **0** to **65536**, with **0** being "minimum EVs" or **"untrained"** and **65536** being "maximum EVs" or **"fully trained"**.

In Campaign, when you first catch a Morty (or receive it from Blips and Chitz) the game uses a special formula (see [Formulas](https://pocket-mortys-resuricktion.github.io/Pocket-Mortys-Mortipedia/guides/Formulas)) for determining the starting EV for each stat.

In Multiplayer, the starting EVs for a Morty are always 0.

In Campaign, the starting EVs for a Morty will never be above 20,000. Example: A freshly caught level 90 Morty will have a starting EV between 0 and (int) floor(20,000 * ( (90 - 5) / 100) ) = 17,000 (inclusive).

The higher your EVs are for a stat, the more of that stat you'll get each time your Morty levels up. These "bonus stats" cap out at 126 additional points you can gain in each stat.

**Example:** A Level 100 Morty with max IVs (16 in each stat) but min (0) EVs (wasn't trained on Wild Mortys) will have:
232 HP, 127 ATK, 127 DEF, and 117 SPD,
while a Level 100 Morty with max IVs (16 in each stat) and max EVs (65536) EVs will have:
358 HP, 253 ATK, 253 DEF, and 243 SPD.
That's a big difference!

This is why it's so important that you train a Morty on Wild Mortys and not just on other trainers before maxing its level. You'll miss out on 126 stat points in each stat if you don't!

## Why should I train EVs?
Great question! As explained above, every time you level up a Morty, its IVs and current EVs are factored into the formula for determining what stats get added to your Morty (if you're interested in the formulas, click [Here](https://pocket-mortys-resuricktion.github.io/Pocket-Mortys-Mortipedia/guides/Formulas)). One way to think of it is that every time you level up, you get additional stat points if your Morty has a higher EV value for that stat than you would with a fresh/untrained Morty.

[YouTube version of the guide](https://youtu.be/A8iom5HKfpM?si=rvaA2jOrT2AFgpqG)

## How many EV stats do I get for each Morty I defeat?
This depends entirely on the base stats of the Morty you're training. For example, if you were to train a  :004Hobo: Hobo Morty by defeating 1 Morty in the wild (any level), you would get 80 HP EV, 70 ATK EV, 75 DEF EV, and 75 SPD EV (because those are the base stats of a Hobo Morty).

Therefore, it doesn't matter at all what level you are EV training at, as long as you defeat enough wild Mortys to achieve max EVs for each stat before hitting level 100.

If, for example, you were to start training a  Hobo Morty that had 0 starting Attack EV, you would need to defeat a whopping 937 Mortys to max your Attack EV! Luckily other Mortys have better base stats!

## How do I know if my Morty is fully EV trained?
You must defeat hundreds of wild mortys to fully EV train a morty. The only way to check if a morty is fully EV trained currently is to use an :MegaSeedAttack:  Attack Mega Seed, :MegaSeedDefence:  Defense Mega Seed, or :MegaSeedSpeed:  Speed Mega Seed on it.

If the game tells you **"This item had no effect on this Morty"** then that Morty is fully EV-trained for the corresponding stat of the mega seed used. If the game lets you use the mega seed, then you still have more training to go.

## What's the best way to EV train?
We recommend starting with a high level Morty that you know has good IVs. Then put another Morty in your party that is a lower level. You're aiming to be able to one or two-shot every wild Morty you encounter, but also not level up too fast because you're going to need to defeat hundreds of Mortys before you reach level 100 (if you're training on Mortys that are too high in level, you may gain too much XP and hit level 100 before maxing out your EVs).

Once you've checked and made sure all your Morty's stats are at max EVs, you can go ahead and level the rest of the way however you'd like, whether that's by fighting Trainers, using Level Up Mega Seeds, or continuing to defeat Wild Mortys.

## What if my Morty is already level 100?
If you trained your Morty to level 100 without EV training, then you're out of luck. At this point there's no way to go back and EV train it and you'll have to deal with less-than-optimal stats at max level for that Morty.

## Why is it taking longer to EV train certain stats than others?
You gain EVs based on the base stats of the Morty you're training, which vary from Morty to Morty. For example, some Mortys may have a high base ATK, but a low base DEF, so you won't raise your EV stats evenly. Because of this, you may defeat hundreds of Mortys and find that you have a higher Attack EV than Defense EV.

## How do I calculate IVs?
You can go [here](https://pocket-mortys-resuricktion.github.io/Pocket-Mortys-Mortipedia/calculators/iv). Simply choose your morty, select whether its Untrained or Fully Trained, enter in its level and stats, and then hit Calculate to get the range of possible IVs. We've included a little "star rating" to help visualize how good each IV is. Remember, 16 is the best IV you can have!

## What's Valuable?
Some of the most valuable IVs are 15/16, and 16/16 which is short for 15/x/x/16. (X is just a placeholder.) Mortys good for raids are usually more valued with max attack and defense. (More about raiders [here](https://pocket-mortys-resuricktion.github.io/Pocket-Mortys-Mortipedia/guides/Raid_Guide)) Mortys useful for pvp are valued more with max speed, and any other Morty is more valuable if perfect or 15/16. Shinys can be valuable at 14/16 too.

# Expert IV and EV Guide
Now that you know the basics, lets go over the more complex parts.
### When is EV applied?
The easiest way to put it is, EV is applied on the killing blow but that's not quite accurate. EV is applied when the opponent Morty dies. The EV is applied to the Morty you had out when the Morty died. This means you can poison a Morty, switch, and the enemies dies with the new Morty out, sharing XP but only the Morty you just switched to got EV. 

This can be used to "implode train". Implode Training is when you use a Morty like :110Blackhole: Black hole Morty to kill itself and the enemy. This gives both Mortys EV without XP allowing for level 5 EV training. You can also do something called "switch leveling" which is where you switch between the Morty you wanna level and the killing Morty. This is done to level Mortys without giving EV. :LevelUpMegaSeed: Level seeds do the same thing but can be hard to find. 
### How much EV do stat seeds give?
:attackstat: :defensestat: :speedstat: These 3 seeds upon use, give exactly 2560 EV per stat. You'd need to use one of the seeds 26 times to fully EV a single stat.
### How to use the HP stat to figure out the other IVs and vise versa
The HP IV is not random but it is an average. To average, follow this formula: 
(AtkIV+DefIV+SpdIV)/3
This will give a number, sometimes with a decimal, the game ignores decimals so don't worry about it. This can be used to see if a Morty has been faked, but most importantly, it can be used to narrow down IVs. I will be going over how to narrow IVs down via ranges but that will be in our next section. By manually calculating the average for both the high end and low end ranges, this can give you a more accurate picture of true HP IV value. Which could then show how much IV points you have to work with.

It might help to think of IVs as simply points. You can have a maximum of 48 points, only 16 points can be put into a single stat at most, and 3 points are forced to be put into one of each stats (it is impossible to have 0 IV). So you have 45 points in total, not all will be used and it's all luck if you even get them all used. But this is important to keep in mind because, if you know how many points a specific HP range can have, it can further narrow down IVs. For example, 15HP IV must have at least 45 points total. If it has 44 points, then it is 14HP IV.  14HP IV must have at least 41 points. This can help narrow down how much IV points your ranged Morty actually has.
### Narrowing IVs
When you enter a level 5 Morty into the IV Calculator, you will get ranges. This is simply because the stats are too small that multiple IVs can share the same stat. This only goes away once your Morty is level 50, however that's a lot of levels just to check a Morty plus it's hard to level a Morty that far without giving it EV or training it. This is how you figure out IVs without leveling it to 50. 

With ranges, keep track of the ranges. If your Morty has a range of 10-16, keep track of the 10 and 16 and which level it was. Then level it without applying EV. If the range goes down to 9-15 then we now know the IV is 10-15. The highest IV range determines the true range, if you then leveled again and the IV was now 15-16, we'd know the IV is 15. If we did this on a separate Morty. It had 15-16 as the IV but the next level showed 10-16, it's still 15-16. Your goal is to find out when it'll separate the range, meaning when the range will show either 10-15 or 16.

### Calculating IVs with some EV (not fully trained)
If you know the base stats of the Morty you're leveling and how many stat seeds, and dazes it got, calculating the IVs is still possible. Stat seeds give 2560 EV per stat, each daze gives the Morty it's base stat in EV, so base stat x # of dazes for every stat. Enter that all into the custom EV Calculator and you got the IVs. 
[Click here for the calculator](<https://pocket-mortys-resuricktion.github.io/Pocket-Mortys-Mortipedia/calculators/iv>)

### Total Combinations of different IVs per HP IV
- 1 HP - 10
- 2 HP - 46
- 3 HP - 109
- 4 HP - 199
- 5 HP - 316
- 6 HP - 448
- 7 HP - 538
- 8 HP - 574
- 9 HP - 556
- 10 HP - 484
- 11 HP - 361
- 12 HP - 235
- 13 HP - 136
- 14 HP - 64
- 15 HP - 19
- 16 HP - 1
### __Max Combinations: 4096__
