tag @s add t_hurt
damage @s 6 minecraft:sweet_berry_bush
title @s actionbar {"text":"茨で傷を負った","color":"red"}
tellraw @s [{"text":"[チュートリアル] ","color":"gold"},{"text":"回復：HP は自然には回復しない。ポーションを手に持ち、右クリック長押しで飲もう。","color":"white"}]
execute unless entity @s[nbt={Inventory:[{id:"minecraft:potion"}]}] run give @s minecraft:potion{Potion:"minecraft:healing",display:{Name:'{"text":"治癒のポーション","italic":false}'}}
