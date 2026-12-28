require("auto-dark-mode").setup({
	set_dark_mode = function()
		vim.api.nvim_set_option_value("background", "dark", {})
		vim.cmd.colorscheme("oxocarbon")
		-- Oxocarbon customization
		vim.api.nvim_set_hl(0, "Pmenu", { bg = "#161616", fg = "#d0d0d0" })
		vim.api.nvim_set_hl(0, "FloatBorder", { bg = "#161616", fg = "#d0d0d0" })
		vim.api.nvim_set_hl(0, "NormalFloat", { bg = "#161616", fg = "#d0d0d0" })
		-- Fix visibility for NonText characters.
		vim.api.nvim_set_hl(0, "NonText", { fg = "#525252" })
	end,
	set_light_mode = function()
		vim.api.nvim_set_option_value("background", "light", {})
		vim.cmd.colorscheme("catppuccin-nvim")
	end,
	update_interval = 3000,
	fallback = "dark",
})
