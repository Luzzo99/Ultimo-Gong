package oath.ring;

import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd;
import com.google.android.libraries.ads.mobile.sdk.rewarded.ServerSideVerificationOptions;

/** Two calls to the ads library written in Java, as in Google's own Unity plugin: from Java they are the same whether the library declares a property or a function. */
final class AdsFacts {
    private AdsFacts() {}

    /** What Google sends back to our server, signed, when the video has been watched. It has to be said before the video is shown. */
    static void proof(RewardedAd ad, String user, String data) { ad.setServerSideVerificationOptions(new ServerSideVerificationOptions(user, data)); }

    /** There was no line, which is not the same as there being no ad. */
    static boolean offline(LoadAdError e) { return String.valueOf(e.getCode()).contains("NETWORK"); }

    /** Why none has come: the name that Google gives to it, and its own words. */
    static String why(LoadAdError e) { return e.getCode() + ", " + e.getMessage(); }
}
