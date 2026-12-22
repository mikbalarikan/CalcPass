using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("CalcPass")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyProduct("CalcPass")]
[assembly: AssemblyDescription("Bilimsel Hesap Makinesi")]

internal sealed class Calculator : Form
{
    readonly WebView2 browser = new WebView2();
    readonly bool test;
    readonly string html = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "CalcPass.html");
    readonly Timer timeout = new Timer { Interval = 25000 };
    readonly float scale;
    int exit = 1;
    bool mini = true;

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using (var form = new Calculator(Array.IndexOf(args, "--smoke-test") >= 0))
        {
            Application.Run(form);
            return form.exit;
        }
    }

    Calculator(bool smoke)
    {
        test = smoke;
        Text = "CalcPass";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(9, 22, 36);
        AutoScaleMode = AutoScaleMode.None;
        using (Graphics g = CreateGraphics()) scale = g.DpiX / 96f;
        MinimumSize = new Size(Px(328), Px(430));
        SetSize(true);
        if (test)
        {
            ShowInTaskbar = false;
            Opacity = 0;
            timeout.Tick += delegate { Fail("Test zaman aşımına uğradı."); };
            timeout.Start();
        }
        browser.Dock = DockStyle.Fill;
        browser.DefaultBackgroundColor = BackColor;
        browser.AllowExternalDrop = false;
        Controls.Add(browser);
        Shown += Start;
    }

    protected override bool ShowWithoutActivation { get { return test; } }
    int Px(int value) { return (int)Math.Round(scale * value); }

    void SetSize(bool compact)
    {
        mini = compact;
        Rectangle work = Screen.FromControl(this).WorkingArea;
        WindowState = FormWindowState.Normal;
        Size desired = SizeFromClientSize(new Size(Px(compact ? 384 : 1120), Px(compact ? 640 : 820)));
        int w = Math.Min(work.Width, desired.Width);
        int h = Math.Min(work.Height, desired.Height);
        int x = Visible ? Math.Max(work.Left, Math.Min(Left, work.Right - w)) : work.X + (work.Width - w) / 2;
        int y = Visible ? Math.Max(work.Top, Math.Min(Top, work.Bottom - h)) : work.Y + (work.Height - h) / 2;
        StartPosition = FormStartPosition.Manual;
        Bounds = new Rectangle(x, y, w, h);
    }

    bool IsLocal(string address)
    {
        Uri uri;
        return Uri.TryCreate(address, UriKind.Absolute, out uri) && uri.IsFile && !uri.IsUnc
            && String.Equals(uri.LocalPath, html, StringComparison.OrdinalIgnoreCase);
    }

    async void Start(object sender, EventArgs args)
    {
        try
        {
            if (!File.Exists(html)) throw new FileNotFoundException("CalcPass.html bulunamadı. ZIP dosyasının tamamını bir klasöre çıkarın.");
            string profile = test
                ? Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", ".sdk", "smoke-profile"))
                : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CalcPass", "WebView2");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            await browser.EnsureCoreWebView2Async(env);
            var view = browser.CoreWebView2;
            view.Settings.AreDefaultContextMenusEnabled = false;
            view.Settings.AreDevToolsEnabled = false;
            view.Settings.AreBrowserAcceleratorKeysEnabled = false;
            view.Settings.IsStatusBarEnabled = false;
            view.NavigationStarting += (s, e) => e.Cancel = !IsLocal(e.Uri);
            view.NewWindowRequested += (s, e) => e.Handled = true;
            view.DownloadStarting += (s, e) => e.Cancel = true;
            view.AddWebResourceRequestedFilter("https://*", CoreWebView2WebResourceContext.All);
            view.AddWebResourceRequestedFilter("http://*", CoreWebView2WebResourceContext.All);
            view.WebResourceRequested += (s, e) => e.Response = env.CreateWebResourceResponse(null, 403, "Offline", "");
            view.WebMessageReceived += Receive;
            view.NavigationCompleted += Ready;
            view.Navigate(new Uri(html).AbsoluteUri + "#mini");
        }
        catch (Exception e) { Fail(e.Message); }
    }

    void Receive(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!IsLocal(e.Source)) return;
        switch (e.WebMessageAsJson)
        {
            case "\"pin\"": TopMost = true; break;
            case "\"unpin\"": TopMost = false; break;
            case "\"mini\"": if (!mini) SetSize(true); break;
            case "\"full\"": if (mini) SetSize(false); break;
        }
    }

    async void Ready(object sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        try
        {
            var view = browser.CoreWebView2;
            if (!e.IsSuccess || !IsLocal(view.Source)) throw new Exception("Hesap makinesi açılamadı.");
            // React may schedule the first render just after navigation completes.
            for (int i = 0; i < 80; ++i)
            {
                if (await view.ExecuteScriptAsync("!!document.querySelector('.shell .actions')") == "true") break;
                await Task.Delay(50);
            }
            string script;
            using (var source = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("host.js")))
                script = source.ReadToEnd().Replace("PIN_INITIAL", TopMost ? "true" : "false");
            if (await view.ExecuteScriptAsync(script) != "true") throw new Exception("Pencere araçları yüklenemedi.");
            if (test) await Smoke(view);
            exit = 0;
            if (test) Close();
        }
        catch (Exception err) { Fail(err.Message); }
    }

    async Task Smoke(CoreWebView2 view)
    {
        await view.ExecuteScriptAsync("document.querySelector('.pin-window').click(); document.querySelector('.mini-toggle').click()");
        for (int i = 0; i < 40 && (!TopMost || mini); ++i) await Task.Delay(50);
        if (!TopMost || mini) throw new Exception("Pencere büyütme veya sabitleme testi başarısız.");
        await view.ExecuteScriptAsync("document.querySelector('.pin-window').click(); document.querySelector('.mini-toggle').click()");
        for (int i = 0; i < 40 && (TopMost || !mini); ++i) await Task.Delay(50);
        if (TopMost || !mini) throw new Exception("Küçük görünüme dönüş başarısız.");
        if (await view.ExecuteScriptAsync("document.documentElement.scrollWidth > innerWidth") == "true")
            throw new Exception("Küçük görünüm pencereye sığmadı.");
        foreach (string key in new [] { "AC", "9", "÷", "4", "=" })
        {
            await view.ExecuteScriptAsync("document.querySelector('[data-code=\"" + key + "\"]').click()");
            await Task.Delay(55);
        }
        for (int i = 0; i < 100; ++i)
        {
            if (await view.ExecuteScriptAsync("document.querySelector('output')?.textContent === '2,25'") == "true") return;
            await Task.Delay(60);
        }
        throw new Exception("9 ÷ 4 işleminin sonucu doğrulanamadı.");
    }

    void Fail(string message)
    {
        if (IsDisposed || Disposing) return;
        exit = 1;
        if (test) Console.Error.WriteLine(message);
        else MessageBox.Show(this, message + "\n\nMicrosoft Edge WebView2 Runtime gerekli. Alternatif olarak CalcPass.html dosyasını doğrudan tarayıcınızda açabilirsiniz.", "CalcPass", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        Close();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) timeout.Dispose();
        base.Dispose(disposing);
    }
}
