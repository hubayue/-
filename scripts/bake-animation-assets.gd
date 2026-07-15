extends SceneTree

const CELL_SIZE := 128
const FRAMES_PER_ANIMATION := 8
const ANIMATION_NAMES := [&"idle", &"run", &"attack", &"hurt", &"dead"]


func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var spec_path := ProjectSettings.globalize_path("res://bake-spec.json")
	var spec_text := FileAccess.get_file_as_string(spec_path)
	var parsed = JSON.parse_string(spec_text)
	if not parsed is Array:
		printerr("bake-spec.json 不是数组")
		quit(2)
		return

	for item in parsed:
		var ok := await _bake_actor(item)
		if not ok:
			quit(3)
			return

	quit(0)


func _bake_actor(item: Dictionary) -> bool:
	var packed := load(String(item.scene)) as PackedScene
	if packed == null:
		printerr("无法加载骨骼场景: ", item.scene)
		return false

	var viewport := SubViewport.new()
	viewport.size = Vector2i(CELL_SIZE, CELL_SIZE)
	viewport.transparent_bg = true
	viewport.disable_3d = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(viewport)

	var stage := Node2D.new()
	# 原场景以脚底为原点；固定锚点能避免每帧裁切造成网页播放抖动。
	stage.position = Vector2(CELL_SIZE * 0.5 + float(item.get("offset_x", 0.0)), CELL_SIZE * 0.70)
	var bake_scale := float(item.get("scale", 1.0))
	stage.scale = Vector2(bake_scale, bake_scale)
	viewport.add_child(stage)

	var actor := packed.instantiate() as Node2D
	if actor == null:
		printerr("骨骼场景根节点不是 Node2D: ", item.scene)
		viewport.queue_free()
		return false

	stage.add_child(actor)
	var player := actor.find_child("AnimationPlayer", true, false) as AnimationPlayer
	if player == null:
		printerr("骨骼场景缺少 AnimationPlayer: ", item.scene)
		viewport.queue_free()
		return false

	var sheet := Image.create(CELL_SIZE * FRAMES_PER_ANIMATION, CELL_SIZE * ANIMATION_NAMES.size(), false, Image.FORMAT_RGBA8)
	sheet.fill(Color(0, 0, 0, 0))
	await process_frame

	for row in ANIMATION_NAMES.size():
		var animation_name: StringName = ANIMATION_NAMES[row]
		if not player.has_animation(animation_name):
			animation_name = &"idle"

		var animation := player.get_animation(animation_name)
		var duration := maxf(animation.length, 0.001)
		var loops := animation.loop_mode != Animation.LOOP_NONE
		for column in FRAMES_PER_ANIMATION:
			var ratio := float(column) / float(FRAMES_PER_ANIMATION if loops else FRAMES_PER_ANIMATION - 1)
			var sample_time := minf(duration - 0.0001, duration * ratio)
			player.play(animation_name)
			player.seek(maxf(0.0, sample_time), true)
			await process_frame
			# headless 模式不会可靠触发 frame_post_draw 信号，主动提交一帧避免烘焙挂起。
			RenderingServer.force_draw(false, 0.0)
			var frame := viewport.get_texture().get_image()
			sheet.blit_rect(frame, Rect2i(0, 0, CELL_SIZE, CELL_SIZE), Vector2i(column * CELL_SIZE, row * CELL_SIZE))

	var output_path := String(item.output)
	DirAccess.make_dir_recursive_absolute(output_path.get_base_dir())
	# 局内实际只显示约 68~112 像素，0.72 在观感稳定的同时能显著减小转发包。
	var error := sheet.save_webp(output_path, true, 0.72)
	viewport.queue_free()
	if error != OK:
		printerr("保存 WebP 失败: ", output_path, " error=", error)
		return false

	print("BAKED ", item.id, " -> ", output_path)
	return true
