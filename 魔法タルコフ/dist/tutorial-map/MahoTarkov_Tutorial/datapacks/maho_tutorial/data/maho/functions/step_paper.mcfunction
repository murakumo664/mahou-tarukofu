tag @s add t_paper
playsound minecraft:block.enchantment_table.use player @s
title @s times 10 50 20
title @s title {"text":"","color":"gold"}
title @s subtitle {"text":"魔法『灯火』が使えるようになった","color":"gold"}
tellraw @s [{"text":"[チュートリアル] ","color":"gold"},{"text":"杖を手に持ち、右クリックで魔法を唱える。杖は祭壇の上にある。","color":"white"}]
tellraw @s {"text":"（魔法の詠唱は開発中です）","color":"gray","italic":true}
