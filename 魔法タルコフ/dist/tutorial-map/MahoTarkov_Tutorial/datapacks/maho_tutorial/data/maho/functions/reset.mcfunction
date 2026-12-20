kill @e[type=item,tag=maho_item]
summon item 20.5 -60 4.5 {Tags:["maho_item"],Age:-32768s,PickupDelay:0s,Item:{id:"minecraft:potion",Count:1b,tag:{Potion:"minecraft:healing",display:{Name:'{"text":"治癒のポーション","italic":false}'}}}}
summon item 65.5 -58.9 -8.5 {Tags:["maho_item"],Age:-32768s,PickupDelay:0s,NoGravity:1b,Glowing:1b,Item:{id:"minecraft:paper",Count:1b,tag:{maho_spell:"tomoshibi",display:{Name:'{"text":"魔法の紙『灯火』","color":"gold","italic":false}',Lore:['{"text":"小さな火を灯す、初歩の魔法","color":"gray","italic":false}']}}}}
summon item 67.5 -58.9 -8.5 {Tags:["maho_item"],Age:-32768s,PickupDelay:0s,NoGravity:1b,Item:{id:"minecraft:stick",Count:1b,tag:{maho_wand:1b,display:{Name:'{"text":"魔法の杖","color":"aqua","italic":false}'}}}}
data modify block 24 -60 6 Items set value [{Slot:13b,id:"minecraft:potion",Count:1b,tag:{Potion:"minecraft:healing",display:{Name:'{"text":"治癒のポーション","italic":false}'}}},{Slot:11b,id:"minecraft:bread",Count:3b}]
tag @a remove t_wake
tag @a remove t_pick
tag @a remove t_inv
tag @a remove t_hurt
tag @a remove t_magic
tag @a remove t_paper
tag @a remove t_lib
clear @a minecraft:potion
clear @a minecraft:paper
clear @a minecraft:stick
clear @a minecraft:bread
effect give @a instant_health 1 5 true
