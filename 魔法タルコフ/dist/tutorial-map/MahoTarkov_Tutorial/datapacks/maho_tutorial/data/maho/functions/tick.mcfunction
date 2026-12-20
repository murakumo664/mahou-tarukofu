execute as @a[tag=!t_wake] at @s run function maho:step_wake
execute as @a[tag=!t_pick,x=15,y=-70,z=-40,dx=200,dy=60,dz=80] at @s run function maho:step_pick
execute as @a[tag=!t_inv] if entity @s[nbt={Inventory:[{id:"minecraft:potion"}]}] run function maho:step_inv
execute as @a[tag=!t_hurt,x=44,y=-70,z=-40,dx=200,dy=60,dz=80] at @s run function maho:step_hurt
execute as @a[tag=!t_magic,x=59,y=-70,z=-40,dx=200,dy=60,dz=80] at @s run function maho:step_magic
execute as @a[tag=!t_paper] if entity @s[nbt={Inventory:[{tag:{maho_spell:"tomoshibi"}}]}] run function maho:step_paper
execute as @a[tag=!t_lib,x=102,y=-61,z=-13,dx=27,dy=17,dz=26] at @s run function maho:step_lib
